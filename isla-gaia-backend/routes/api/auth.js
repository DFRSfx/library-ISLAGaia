const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const { body, validationResult } = require('express-validator');
const User = require('../../models/User');
const TokenBlacklist = require('../../models/TokenBlacklist');
const { authenticateToken } = require('../../middleware/auth');
const { convertImagePathToUrlFromRequest } = require('../../utils/imageUrlHelper');
const emailService = require('../../services/emailService');
const ldapService = require('../../services/ldapService');
const { logAudit } = require('../../utils/auditLog');
const { JWT_TOKEN_EXPIRES_MS, JWT_REFRESH_TOKEN_EXPIRES_MS } = require('../../constants/timing');
const { USER_STATUS } = require('../../constants/status');
const router = express.Router();

/**
 * @route POST /api/auth/login
 * @desc Hybrid authentication: LDAP (Active Directory) for students/professors/s-staff and network admins, local database for email-based accounts
 * @access Public
 *
 * @param {Object} req.body - Login credentials
 * @param {string} req.body.identifier - User's email (admin) or internal number (ex: a22307370, p12345678, b20001234)
 * @param {string} req.body.password - User's password (plaintext, validated against LDAP or bcrypt hash)
 *
 * @returns {Object} 200 - Authentication successful
 * @returns {Object} return.user - User profile information
 * @returns {number} return.user.id - User ID
 * @returns {string} return.user.nome - User's full name
 * @returns {string} return.user.email - User's email
 * @returns {string} return.user.role - User's role (STUDENT, PROFESSOR, LIBRARIAN, ADMIN)
 * @returns {string|null} return.user.numero_interno - Internal number (a=student, p=professor, b=librarian, etc.)
 * @returns {string|null} return.user.profile_img - URL to profile image
 * @returns {string} return.authMethod - Authentication method used ('ldap' or 'local')
 *
 * @returns {Object} 400 - Validation errors
 * @returns {Array} return.errors - Array of validation error objects
 *
 * @returns {Object} 401 - Authentication failed
 * @returns {string} return.error - Error message:
 *   - "Credenciais inválidas" - Invalid credentials
 *   - "Conta suspensa" - Account suspended
 *   - "Esta conta não tem password local configurada" - Local password not set
 *   - "Esta conta usa autenticação institucional. Disponível apenas na rede da escola." - LDAP-only account accessed outside network
 *
 * @returns {Object} 500 - Internal server error
 * @returns {string} return.error - "Erro interno do servidor"
 *
 * @authenticationFlow
 * 1. Identifier Detection:
 *    - Contains '@' → Email → Try LOCAL authentication
 *    - Matches '[a|p|s][8 digits]' pattern (ex: a12345678, p12345678, s11223344) → Internal number → Try LDAP first, then LOCAL fallback
 *    - Free-format AD username (ex: jalvarenga) → Network admin → Try LDAP first, then LOCAL (must exist in DB)
 *
 * 2. LDAP Authentication (if enabled and internal number detected):
 *    - Binds to Active Directory with user credentials
 *    - On success: Creates/updates user in local database with appropriate role
 *    - On failure: Falls back to local authentication
 * 
 * 3. Local Authentication (admins or LDAP fallback):
 *    - Queries database by email or numero_interno
 *    - Validates password using bcrypt
 *    - Requires password_hash to be set
 *
 * @supportedNumberFormats
 * - a[8 digits]: Students (alunos) - ex: a22307370 → role STUDENT
 * - p[8 digits]: Professors (professores) - ex: p12345678 → role PROFESSOR
 * - s[8 digits]: Other staff types - ex: s11223344 → role STUDENT
 * - Free-format AD usernames (ex: jalvarenga) → network/admin users, must exist in local DB
 *
 * @sideEffects
 * - Attempts LDAP bind if LDAP_ENABLED=true and identifier is internal number
 * - Queries LDAP server for user attributes (mail, displayName, memberOf)
 * - Creates new user in local database on first LDAP login (role mapped from prefix or LDAP groups)
 * - Updates email/name from LDAP if changed
 * - Queries local database by email or numero_interno for fallback
 * - Validates password with bcrypt for local authentication
 * - Generates two JWT tokens (access + refresh)
 * - Sets HTTP-only cookies with tokens
 * - Logs authentication action with method used
 * - Logs errors to console
 *
 * @security
 * - LDAP credentials validated against Active Directory (network-dependent)
 * - Local passwords compared using bcrypt (timing-safe)
 * - Account status (estado='activo') checked before granting access
 * - LDAP users cannot authenticate with local password outside school network
 * - JWT tokens signed with secret keys from environment
 * - Tokens stored in HTTP-only, SameSite cookies
 * - Supports both secure institutional auth (LDAP) and local fallback
 *
 * @configuration
 * Environment variables required:
 * - LDAP_ENABLED: Enable/disable LDAP authentication
 * - LDAP_SERVER: Active Directory server IP (ex: 192.168.10.2)
 * - LDAP_PORT: LDAP port (389)
 * - LDAP_BASE_DN: Base DN (DC=alunos,DC=local)
 * - LDAP_DOMAIN: Domain suffix (alunos.local)
 * - JWT_SECRET: Access token signing key
 * - JWT_REFRESH_SECRET: Refresh token signing key
 *
 * @example
 * // Admin login (email-based, local auth)
 * POST /api/auth/login
 * Body: {
 *   "identifier": "admin@islagaia.pt",
 *   "password": "admin_password"
 * }
 * Response: {
 *   "user": {
 *     "id": 1,
 *     "nome": "Admin User",
 *     "email": "admin@islagaia.pt",
 *     "role": "ADMIN",
 *     "numero_interno": null,
 *     "profile_img": null
 *   },
 *   "authMethod": "local"
 * }
 *
 * @example
 * // Student login (student number, LDAP auth - on school network)
 * POST /api/auth/login
 * Body: {
 *   "identifier": "a22307370",
 *   "password": "student_ad_password"
 * }
 * Response: {
 *   "user": {
 *     "id": 123,
 *     "nome": "João Silva",
 *     "email": "a22307370@alunos.local",
 *     "role": "STUDENT",
 *     "numero_interno": "a22307370",
 *     "profile_img": null
 *   },
 *   "authMethod": "ldap"
 * }
 *
 * @example
 * // Professor login (professor number, LDAP auth - on school network)
 * POST /api/auth/login
 * Body: {
 *   "identifier": "p12345678",
 *   "password": "professor_ad_password"
 * }
 * Response: {
 *   "user": {
 *     "id": 45,
 *     "nome": "Dr. Maria Santos",
 *     "email": "p12345678@alunos.local",
 *     "role": "PROFESSOR",
 *     "numero_interno": "p12345678",
 *     "profile_img": null
 *   },
 *   "authMethod": "ldap"
 * }
 *
 * @example
 * // Librarian with local password (internal number format, local auth)
 * POST /api/auth/login
 * Body: {
 *   "identifier": "b20001234",
 *   "password": "local_password"
 * }
 * Response: {
 *   "user": {
 *     "id": 78,
 *     "nome": "Ana Bibliotecária",
 *     "email": "ana@islagaia.pt",
 *     "role": "LIBRARIAN",
 *     "numero_interno": "b20001234",
 *     "profile_img": "/uploads/ana.jpg"
 *   },
 *   "authMethod": "local"
 * }
 */
router.post('/login', [
    body('identifier').notEmpty().withMessage('Email ou número interno é obrigatório'),
    body('password').notEmpty().withMessage('Password é obrigatória')
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const { identifier, password } = req.body;
        const ldapEnabled = process.env.AUTH_API_ENABLED !== undefined ? process.env.AUTH_API_ENABLED === 'true' : process.env.LDAP_ENABLED === 'true';

        let user = null;
        let authMethod = null;

        // ============================================
        // DETEÇÃO DO TIPO DE IDENTIFIER
        // ============================================
        const isEmail = identifier.includes('@');

        // Apenas alunos (a) e professores (p) e outros staff (s) seguem o formato [letra][8 dígitos]
        // Bibliotecários e funcionários (b, f) foram removidos — autenticam com email ou são geridos localmente
        const isInternalNumber = /^[apsAPS]\d{8}$/.test(identifier);

        // Admins de rede ou outros utilizadores AD com formato livre (ex: jalvarenga)
        const isNetworkUser = !isEmail && !isInternalNumber && /^[a-zA-Z]/.test(identifier) && identifier.length > 1;

        // ============================================
        // ESTRATÉGIA 1: Email → Autenticação LOCAL
        // ============================================
        if (isEmail) {
            console.log(`Email detected: ${identifier} - trying LOCAL auth`);
            
            user = await User.findByEmail(identifier);
            
            if (user) {
                // Verifica se tem password local
                if (!user.password_hash) {
                    return res.status(401).json({ error: 'Credenciais inválidas' });
                }

                // Valida password com bcrypt
                const validPassword = await bcrypt.compare(password, user.password_hash);
                if (!validPassword) {
                    return res.status(401).json({ error: 'Credenciais inválidas' });
                }

                authMethod = 'local';
                console.log('✅ Local authentication successful (email)');
            } else {
                return res.status(401).json({ error: 'Credenciais inválidas' });
            }
        }

        // ============================================
        // ESTRATÉGIA 2: Número Interno → Auth API primeiro, LOCAL depois
        // ============================================
        else if (isInternalNumber) {
            console.log(`Internal number detected: ${identifier} (prefix: ${identifier.charAt(0)})`);

            // FASE 2.1: Tenta Auth API (se habilitado)
            if (ldapEnabled) {
                try {
                    console.log('Attempting Auth API authentication...');
                    const ldapUser = await ldapService.authenticate(identifier, password, req.headers.origin);
                    
                    if (ldapUser) {
                        authMethod = 'ldap';
                        console.log('✅ Auth API authentication successful');

                        // Busca utilizador na BD local por número interno
                        user = await User.findByNumeroInterno(ldapUser.username);

                        // Se não existir, cria automaticamente
                        if (!user) {
                            console.log('Creating new user from Auth API data');
                            
                            // Mapeia role baseado no prefixo do número interno
                            const roleMap = {
                                'a': 'STUDENT',
                                'p': 'PROFESSOR',
                                's': 'STUDENT'
                            };
                            
                            const prefix = ldapUser.username.charAt(0).toLowerCase();
                            const defaultRole = roleMap[prefix] || 'STUDENT';
                            
                            user = await User.createFromLDAP({
                                ...ldapUser,
                                role: defaultRole
                            });
                            
                            console.log(`User created with role: ${defaultRole}`);
                        } else {
                            // Atualiza email/nome/telefone se mudaram no serviço remoto
                            const updates = {};

                            if (user.email !== ldapUser.email) {
                                updates.email = ldapUser.email;
                            }
                            if (user.nome !== ldapUser.displayName) {
                                updates.nome = ldapUser.displayName;
                            }

                            // Update phone number if it changed
                            if (ldapUser.telephoneNumber) {
                                const phoneDigits = ldapUser.telephoneNumber.replace(/\D/g, '');
                                const cleanPhone = phoneDigits ? parseInt(phoneDigits, 10) : null;
                                if (cleanPhone && user.phonenumber !== cleanPhone) {
                                    updates.phonenumber = cleanPhone;
                                }
                            }

                            // Only update if there are changes
                            if (Object.keys(updates).length > 0) {
                                await User.update(user.id, updates);
                                // Update local user object
                                Object.assign(user, updates);
                            }
                        }
                    }
                } catch (ldapError) {
                    console.error('Auth API error (will try local fallback):', ldapError.message);
                    // Continua para fallback local
                }
            }

            // FASE 2.2: Fallback para autenticação LOCAL
            if (!user) {
                console.log('Auth API failed or disabled - trying LOCAL auth as fallback');
                
                // Busca por número interno na BD local
                user = await User.findByNumeroInterno(identifier);

                if (user) {
                    // Verifica se tem password local
                    if (!user.password_hash) {
                        return res.status(401).json({ 
                            error: 'Esta conta usa autenticação institucional.' 
                        });
                    }

                    // Valida password com bcrypt
                    const validPassword = await bcrypt.compare(password, user.password_hash);
                    if (!validPassword) {
                        return res.status(401).json({ error: 'Credenciais inválidas' });
                    }

                    authMethod = 'local';
                    console.log('✅ Local authentication successful (numero_interno)');
                } else {
                    return res.status(401).json({ error: 'Credenciais inválidas' });
                }
            }
        }
        
        // ============================================
        // ESTRATÉGIA 3: Admin de rede / utilizador AD com formato livre (ex: jalvarenga)
        // ============================================
        else if (isNetworkUser) {
            console.log(`Network user detected: ${identifier} - trying Auth API then LOCAL`);

            if (ldapEnabled) {
                try {
                    const ldapUser = await ldapService.authenticate(identifier, password, req.headers.origin);
                    if (ldapUser) {
                        authMethod = 'ldap';
                        console.log('✅ Auth API authentication successful (network user)');
                        user = await User.findByNumeroInterno(ldapUser.username);
                        if (!user) {
                            console.warn(`Network user ${identifier} authenticated via Auth API but not in local DB`);
                        }
                    }
                } catch (ldapError) {
                    console.error('Auth API error for network user (trying local):', ldapError.message);
                }
            }

            if (!user) {
                console.log('Trying LOCAL auth for network user');
                user = await User.findByNumeroInterno(identifier);
                if (user) {
                    if (!user.password_hash) {
                        return res.status(401).json({
                            error: 'Esta conta usa autenticação institucional.'
                        });
                    }
                    const validPassword = await bcrypt.compare(password, user.password_hash);
                    if (!validPassword) {
                        return res.status(401).json({ error: 'Credenciais inválidas' });
                    }
                    authMethod = 'local';
                    console.log('✅ Local authentication successful (network user)');
                } else {
                    return res.status(401).json({ error: 'Credenciais inválidas' });
                }
            }
        }

        // ============================================
        // ESTRATÉGIA 4: Formato desconhecido
        // ============================================
        else {
            console.log(`Unknown identifier format: ${identifier}`);
            return res.status(401).json({ error: 'Credenciais inválidas' });
        }

        // ============================================
        // VALIDAÇÕES FINAIS
        // ============================================
        
        if (!user) {
            return res.status(401).json({ error: 'Credenciais inválidas' });
        }

        // Verifica estado da conta
        if (user.estado !== USER_STATUS.ACTIVE) {
            return res.status(401).json({ error: 'Conta suspensa' });
        }

        // ============================================
        // GERAÇÃO DE TOKENS JWT
        // ============================================

        const token = jwt.sign(
            { userId: user.id, email: user.email, role: user.role },
            process.env.JWT_SECRET,
            { expiresIn: process.env.JWT_EXPIRES_IN || '15m' }
        );

        const refreshToken = jwt.sign(
            { userId: user.id },
            process.env.JWT_REFRESH_SECRET,
            { expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d' }
        );

        // Log da ação com método de autenticação
        await logAudit(user.id, 'LOGIN', 'USER', user.id, { 
            authMethod,
            identifierType: isEmail ? 'email' : 'numero_interno',
            prefix: isInternalNumber ? identifier.charAt(0) : null
        });

        // Set JWT tokens as HTTP-only cookies
        res.cookie('authToken', token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax',
            maxAge: JWT_TOKEN_EXPIRES_MS
        });

        res.cookie('refreshToken', refreshToken, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax',
            maxAge: JWT_REFRESH_TOKEN_EXPIRES_MS
        });

        res.json({
            user: {
                id: user.id,
                nome: user.nome,
                email: user.email,
                role: user.role,
                numero_interno: user.numero_interno,
                profile_img: convertImagePathToUrlFromRequest(user.profile_img, req)
            },
            authMethod // Útil para debug: 'ldap' ou 'local'
        });

    } catch (error) {
        console.error('Erro no login:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});


/**
 * @route GET /api/auth/profile
 * @desc Retrieves the authenticated user's profile information
 * @access Private (requires valid JWT token)
 *
 * @middleware authenticateToken - Validates JWT and attaches user to req.user
 *
 * @returns {Object} 200 - User profile data
 * @returns {number} return.id - User ID
 * @returns {string} return.nome - User's full name
 * @returns {string} return.email - User's email address
 * @returns {string} return.role - User's role (STUDENT, PROFESSOR, LIBRARIAN, ADMIN)
 * @returns {string|null} return.numero_interno - Internal student/employee number
 * @returns {number|null} return.departamento_id - Department ID (for professors/staff)
 * @returns {string} return.estado - Account status (activo, suspenso)
 * @returns {string|null} return.profile_img - URL to profile image
 *
 * @returns {Object} 401 - Unauthorized (invalid/missing token)
 * @returns {string} return.error - Error message from authenticateToken middleware
 *
 * @returns {Object} 500 - Internal server error
 * @returns {string} return.error - "Erro interno do servidor"
 *
 * @sideEffects
 * - Logs error to console on failure
 * - User data is already loaded by authenticateToken middleware
 *
 * @security
 * - Requires valid JWT token in Authorization header
 * - Token must not be expired
 * - User must exist and be active
 *
 * @example
 * GET /api/auth/profile
 * Headers: {
 *   "Authorization": "Bearer eyJhbGciOiJIUzI1NiIs..."
 * }
 * Response: {
 *   "id": 123,
 *   "nome": "João Silva",
 *   "email": "student@islagaia.pt",
 *   "role": "STUDENT",
 *   "numero_interno": "2024001",
 *   "departamento_id": null,
 *   "estado": "activo",
 *   "profile_img": "/uploads/profile123.jpg"
 * }
 */
router.get('/profile', authenticateToken, async (req, res) => {
    try {
        const user = req.user; // Set by authenticateToken middleware

        res.json({
            id: user.id,
            nome: user.nome,
            email: user.email,
            role: user.role,
            numero_interno: user.numero_interno,
            departamento_id: user.departamento_id,
            estado: user.estado,
            profile_img: convertImagePathToUrlFromRequest(user.profile_img, req)
        });
    } catch (error) {
        console.error('Erro ao buscar perfil:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

/**
 * @route POST /api/auth/logout
 * @desc Logs out a user and invalidates their tokens
 * @access Public
 *
 * @returns {Object} 200 - Logout successful
 * @returns {string} return.message - "Logout realizado com sucesso"
 *
 * @sideEffects
 * - Clears authentication cookies
 * - Blacklists current access and refresh tokens (if present)
 * - Tokens cannot be reused after logout
 *
 * @security
 * - Implements server-side token revocation
 * - Blacklisted tokens are immediately invalidated
 * - Prevents token replay attacks after logout
 *
 * @example
 * POST /api/auth/logout
 * Response: {
 *   "message": "Logout realizado com sucesso"
 * }
 */
router.post('/logout', async (req, res) => {
    try {
        // Get tokens from cookies to blacklist them
        const accessToken = req.cookies?.authToken;
        const refreshToken = req.cookies?.refreshToken;

        // Blacklist tokens if they exist
        if (accessToken || refreshToken) {
            try {
                const tokenExp = 15 * 60; // 15 minutes default
                const refreshExp = 7 * 24 * 60 * 60; // 7 days default

                if (accessToken) {
                    try {
                        const decoded = jwt.verify(accessToken, process.env.JWT_SECRET);
                        const expiresAt = new Date(decoded.exp * 1000);
                        await TokenBlacklist.blacklistToken(
                            crypto.createHash('sha256').update(accessToken).digest('hex'),
                            decoded.userId,
                            'access',
                            expiresAt,
                            'logout'
                        );
                    } catch (_verifyErr) {
                        // Invalid/expired access token — nothing to revoke
                    }
                }

                if (refreshToken) {
                    try {
                        const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
                        const expiresAt = new Date(decoded.exp * 1000);
                        await TokenBlacklist.blacklistToken(
                            crypto.createHash('sha256').update(refreshToken).digest('hex'),
                            decoded.userId,
                            'refresh',
                            expiresAt,
                            'logout'
                        );
                    } catch (_verifyErr) {
                        // Invalid/expired refresh token — nothing to revoke
                    }
                }
            } catch (error) {
                console.error('Erro ao blacklist tokens:', error);
                // Continue with logout even if blacklist fails
            }
        }

        // Clear authentication cookies
        res.clearCookie('authToken', {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax'
        });
        res.clearCookie('refreshToken', {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax'
        });
        res.json({ message: 'Logout realizado com sucesso' });
    } catch (error) {
        console.error('Erro no logout:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

/**
 * @route POST /api/auth/refresh
 * @desc Generates a new access token and refresh token using a valid refresh token
 * @access Public (requires valid refresh token in cookie)
 *
 * @returns {Object} 200 - New access token generated
 * @returns {string} return.message - "Token refreshed successfully"
 *
 * @returns {Object} 401 - User not found or inactive
 * @returns {string} return.error - "Utilizador não encontrado ou inativo"
 *
 * @returns {Object} 403 - Invalid or expired refresh token
 * @returns {string} return.error - "Refresh token inválido"
 *
 * @sideEffects
 * - Verifies refresh token with JWT_REFRESH_SECRET
 * - Checks if refresh token is blacklisted
 * - Queries database for user by ID
 * - Checks user account status
 * - Generates new access token with current user data
 * - Generates new refresh token (token rotation)
 * - Blacklists old refresh token
 *
 * @security
 * - Refresh token must be valid and not expired
 * - Refresh token must not be blacklisted
 * - User account must exist and be active (estado = 'activo')
 * - New token includes fresh user data (role may have changed)
 * - Implements refresh token rotation (old token invalidated)
 *
 * @remarks
 * Token refresh flow:
 * 1. Client detects access token is expired
 * 2. Client sends refresh token via cookie to this endpoint
 * 3. Server validates refresh token
 * 4. Server checks if refresh token is blacklisted
 * 5. Server checks user is still active
 * 6. Server issues new access token with updated user data
 * 7. Server issues new refresh token (old one is invalidated)
 * 8. Client receives both tokens in cookies
 *
 * @example
 * POST /api/auth/refresh
 * Response: {
 *   "message": "Token refreshed successfully"
 * }
 */
router.post('/refresh', async (req, res) => {
    try {
        // Only accept refresh token from cookies (HTTP-only)
        const refreshToken = req.cookies?.refreshToken;

        if (!refreshToken) {
            return res.status(403).json({ error: 'Refresh token inválido' });
        }

        // Check if refresh token is blacklisted
        const tokenHash = crypto.createHash('sha256').update(refreshToken).digest('hex');
        const isBlacklisted = await TokenBlacklist.isBlacklistedAndValid(tokenHash);
        if (isBlacklisted) {
            return res.status(403).json({ error: 'Refresh token inválido' });
        }

        const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);

        const user = await User.findById(decoded.userId);

        if (!user || user.estado !== USER_STATUS.ACTIVE) {
            return res.status(401).json({ error: 'Utilizador não encontrado ou inativo' });
        }

        // Generate new access token
        const newAccessToken = jwt.sign(
            { userId: user.id, email: user.email, role: user.role },
            process.env.JWT_SECRET,
            { expiresIn: process.env.JWT_EXPIRES_IN || '15m' }
        );

        // Generate new refresh token (token rotation)
        const newRefreshToken = jwt.sign(
            { userId: user.id },
            process.env.JWT_REFRESH_SECRET,
            { expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d' }
        );

        // Blacklist old refresh token
        try {
            const oldTokenExp = new Date(decoded.exp * 1000);
            await TokenBlacklist.blacklistToken(
                tokenHash,
                user.id,
                'refresh',
                oldTokenExp,
                'token-rotation'
            );
        } catch (error) {
            console.error('Erro ao blacklist token antigo:', error);
            // Continue even if blacklist fails
        }

        // Set new access token as HTTP-only cookie
        res.cookie('authToken', newAccessToken, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax',
            maxAge: JWT_TOKEN_EXPIRES_MS
        });

        // Set new refresh token as HTTP-only cookie
        res.cookie('refreshToken', newRefreshToken, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax',
            maxAge: JWT_REFRESH_TOKEN_EXPIRES_MS
        });

        res.json({ message: 'Token refreshed successfully' });
    } catch (error) {
        console.error('Erro ao refresh token:', error);
        return res.status(403).json({ error: 'Refresh token inválido' });
    }
});

module.exports = router;
