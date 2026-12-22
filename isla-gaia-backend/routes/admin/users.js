const express = require('express');
const { query, body, validationResult } = require('express-validator');
const db = require('../../config/database');
const User = require('../../models/User');
const ldapService = require('../../services/ldapService');
const { logAudit } = require('../../utils/auditLog');
const { USER_STATUS } = require('../../constants/status');

const router = express.Router();

/**
 * GET /api/admin/users - List users with pagination and filters
 *
 * @route GET /api/admin/users
 * @access Admin, Librarian
 */
router.get('/users', [
    query('page').optional().isInt({ min: 1 }),
    query('limit').optional().isInt({ min: 1, max: 100 }),
    query('search').optional().trim(),
    query('accountType').optional().trim(),
    query('status').optional().trim()
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 20;
        const offset = (page - 1) * limit;
        const search = req.query.search || '';
        const accountType = req.query.accountType || '';
        const status = req.query.status || '';

        let query = `
            SELECT
                id, email, nome, role,
                numero_interno as numero_estudante,
                phonenumber, estado, profile_img,
                created_at, updated_at
            FROM users
            WHERE 1=1
        `;

        const params = [];

        if (search) {
            query += ` AND (id = ? OR nome LIKE ? OR email LIKE ? OR numero_interno LIKE ?)`;
            // Try to parse search as int for ID search, otherwise use 0
            const searchId = !isNaN(search) ? parseInt(search) : 0;
            params.push(searchId, `%${search}%`, `%${search}%`, `%${search}%`);
        }

        if (accountType) {
            query += ` AND role = ?`;
            params.push(accountType.toUpperCase());
        }

        if (status) {
            query += ` AND estado = ?`;
            params.push(status);
        }

        // Contar total - use same WHERE conditions
        let countQuery = `SELECT COUNT(*) as count FROM users WHERE 1=1`;
        let countParams = [];

        if (search) {
            countQuery += ` AND (id = ? OR nome LIKE ? OR email LIKE ? OR numero_interno LIKE ?)`;
            const searchId = !isNaN(search) ? parseInt(search) : 0;
            countParams = [searchId, `%${search}%`, `%${search}%`, `%${search}%`];
        }

        if (accountType) {
            countQuery += ` AND role = ?`;
            countParams.push(accountType.toUpperCase());
        }

        if (status) {
            countQuery += ` AND estado = ?`;
            countParams.push(status);
        }

        // Execute count query first (mais eficiente)
        const [countResult] = await db.query(countQuery, countParams);
        const total = countResult[0]?.count || 0;

        // Fetch DB rows only when there are results
        let result = [];
        if (total > 0) {
            query += ` ORDER BY created_at DESC LIMIT ? OFFSET ?`;
            params.push(limit, offset);
            const [rows] = await db.query(query, params);
            result = rows;
        }

        // Append LDAP results for users not yet in the database
        // (runs even when DB returns 0 results)
        let ldapUsers = [];
        if (search && search.length >= 2) {
            try {
                const ldapResults = await ldapService.searchUsersByTerm(search);
                const dbNumeros = result.map(u => u.numero_estudante).filter(Boolean);
                ldapUsers = ldapResults
                    .filter(lu => lu.username && !dbNumeros.includes(lu.username))
                    .map(lu => ({
                        id: null,
                        email: lu.email,
                        nome: lu.displayName,
                        numero_estudante: lu.username,
                        phonenumber: null,
                        estado: null,
                        profile_img: null,
                        source: 'ldap'
                    }));
            } catch (ldapErr) {
                // LDAP search failure is non-fatal
                console.error('LDAP search error (non-fatal):', ldapErr.message);
            }
        }

        res.json({
            data: [...result, ...ldapUsers],
            pagination: {
                page,
                limit,
                total,
                totalPages: Math.ceil(total / limit)
            }
        });
    } catch (error) {
        console.error('Erro ao listar utilizadores:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

/**
 * POST /api/admin/users/provision-from-ldap - Create a user from LDAP data
 * Used when a librarian creates a loan for a user who has never logged in before
 *
 * @route POST /api/admin/users/provision-from-ldap
 * @access Admin, Librarian
 */
router.post('/users/provision-from-ldap', [
    body('numero_interno').notEmpty().trim()
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const { numero_interno } = req.body;

        // Return existing user if already in DB
        const existing = await User.findByNumeroInterno(numero_interno);
        if (existing) {
            return res.json({ data: existing });
        }

        // Fetch from LDAP using service account
        const ldapUser = await ldapService.getUserByServiceAccount(numero_interno);
        if (!ldapUser) {
            return res.status(404).json({ error: 'Utilizador não encontrado no LDAP' });
        }

        // Map role from numero_interno prefix (aligned with auth.js)
        const roleMap = { a: 'STUDENT', p: 'PROFESSOR', s: 'STUDENT' };
        const prefix = numero_interno.charAt(0).toLowerCase();
        const role = roleMap[prefix] || 'STUDENT';

        const newUser = await User.createFromLDAP({ ...ldapUser, role });

        await logAudit(req.user.id, 'PROVISION_LDAP_USER', 'USER', newUser.id, {
            numero_interno,
            nome: newUser.nome,
            role
        });

        return res.status(201).json({ data: newUser });
    } catch (error) {
        console.error('Erro ao provisionar utilizador LDAP:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

/**
 * PUT /api/admin/users/:identifier - Update user information
 *
 * @route PUT /api/admin/users/:identifier
 * @access Admin, Librarian
 */
router.put('/users/:identifier', [
    body('email').optional().isEmail(),
    body('nome').optional().trim(),
    body('role').optional().isIn(['STUDENT', 'PROFESSOR', 'LIBRARIAN', 'ADMIN']),
    body('numero_interno').optional().trim(),
    body('phonenumber').optional(),
    body('estado').optional().isIn([USER_STATUS.ACTIVE, USER_STATUS.SUSPENDED]),
    body('isActive').optional().isBoolean()
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const identifier = req.params.identifier;
        const { email, nome, role, numero_interno, phonenumber, estado, isActive } = req.body;

        // Primeiro, encontrar o usuário pelo numero_interno ou id
        let query = 'SELECT id, email, nome, role, numero_interno FROM users WHERE ';
        let params = [];

        if (isNaN(identifier)) {
            // É uma string com letras, procurar por numero_interno exato
            query += 'numero_interno = ?';
            params = [identifier];
        } else {
            // É numérico, tentar por numero_interno ou id
            query += '(numero_interno = ? OR id = ?)';
            params = [identifier, parseInt(identifier)];
        }

        // Verificar se o usuário existe
        const [existingUser] = await db.query(query, params);

        if (existingUser.length === 0) {
            return res.status(404).json({ error: 'Utilizador não encontrado' });
        }

        const userId = existingUser[0].id;
        const previousUser = existingUser[0];

        // Prevent privilege escalation: only ADMINs can modify ADMIN users or assign ADMIN role
        if (req.user.role !== 'ADMIN' && (previousUser.role === 'ADMIN' || role === 'ADMIN')) {
            return res.status(403).json({ error: 'Apenas administradores podem gerir contas de administrador' });
        }

        // Construir query de atualização dinamicamente e preparar log de mudanças
        const updates = [];
        const updateParams = [];
        const changes = {};

        if (email !== undefined && email !== previousUser.email) {
            updates.push('email = ?');
            updateParams.push(email);
            changes.email = { from: previousUser.email, to: email };
        }
        if (nome !== undefined && nome !== previousUser.nome) {
            updates.push('nome = ?');
            updateParams.push(nome);
            changes.nome = { from: previousUser.nome, to: nome };
        }
        if (role !== undefined) {
            updates.push('role = ?');
            updateParams.push(role);
            changes.role = { to: role };
        }
        if (numero_interno !== undefined && numero_interno !== previousUser.numero_interno) {
            updates.push('numero_interno = ?');
            updateParams.push(numero_interno);
            changes.numero_interno = { from: previousUser.numero_interno, to: numero_interno };
        }
        if (phonenumber !== undefined) {
            updates.push('phonenumber = ?');
            updateParams.push(phonenumber);
            changes.phonenumber = { to: phonenumber };
        }
        if (estado !== undefined) {
            updates.push('estado = ?');
            updateParams.push(estado);
            changes.estado = { to: estado };
        }
        if (isActive !== undefined) {
            const newEstado = isActive ? USER_STATUS.ACTIVE : USER_STATUS.SUSPENDED;
            updates.push('estado = ?');
            updateParams.push(newEstado);
            changes.estado = { to: newEstado };
        }

        if (updates.length > 0) {
            updates.push('updated_at = NOW()');
            updateParams.push(userId);
            const updateQuery = `UPDATE users SET ${updates.join(', ')} WHERE id = ?`;

            await db.query(updateQuery, updateParams);

            // Log de auditoria - determine action based on what changed
            let action = 'UPDATE_USER';
            if (changes.estado) {
                // Check if estado changed to USER_STATUS.SUSPENDED
                if (changes.estado.to === USER_STATUS.SUSPENDED) {
                    action = 'SUSPEND_USER';
                } else if (changes.estado.to === USER_STATUS.ACTIVE && changes.estado.from === USER_STATUS.SUSPENDED) {
                    action = 'ACTIVATE_USER';
                }
            }

            await logAudit(req.user.id, action, 'USER', userId, {
                user_email: previousUser.email,
                user_name: previousUser.nome,
                changes: changes
            });
        }

        res.json({ message: 'Utilizador atualizado com sucesso' });
    } catch (error) {
        console.error('❌ Erro ao atualizar utilizador:', error);
        res.status(500).json({
            error: 'Erro interno do servidor'
        });
    }
});

module.exports = router;
