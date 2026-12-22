/**
 * External Authentication Service (Replaces legacy LDAP with Auth REST API)
 * Documentation:
 * Base URL: https://auth.dariosoares.dev
 * Header: X-API-Key (sent on every /v1 request)
 * Origin Header: Required for approved origins verification
 * Auth Endpoint: POST /v1/auth
 * Health Endpoint: GET /health
 */

class LDAPService {
    constructor() {
        this.baseUrl = (process.env.AUTH_API_URL || 'https://auth.dariosoares.dev').replace(/\/+$/, '');
        this.apiKey = process.env.AUTH_API_KEY || process.env.LDAP_API_KEY || '';
    }

    /**
     * Verifica se o serviço de autenticação externa está ativado
     */
    isEnabled() {
        if (process.env.AUTH_API_ENABLED !== undefined) {
            return process.env.AUTH_API_ENABLED === 'true';
        }
        if (process.env.LDAP_ENABLED !== undefined) {
            return process.env.LDAP_ENABLED === 'true';
        }
        return true;
    }

    /**
     * Autentica utilizador via Auth REST API (POST /v1/auth)
     * @param {string} username - Número de estudante ou utilizador (ex: a22307370, jdoe)
     * @param {string} password - Password do utilizador
     * @param {string} [clientOrigin] - Origin do cliente (opcional)
     * @returns {Promise<Object|null>} - Dados do utilizador da API ou null
     */
    async authenticate(username, password, clientOrigin = null) {
        if (!this.isEnabled()) {
            console.log('Authentication API is disabled');
            return null;
        }

        const url = `${this.baseUrl}/v1/auth`;
        const headers = {
            'Content-Type': 'application/json'
        };

        const apiKey = process.env.AUTH_API_KEY || process.env.LDAP_API_KEY || this.apiKey;
        if (apiKey) {
            headers['X-API-Key'] = apiKey;
        }

        // Configura o cabeçalho Origin com o domínio configurado (não encaminha Origin não confiável do cliente)
        const origin = (process.env.FRONTEND_URL || 'https://bibliotecaislagaia.dariosoares.dev').replace(/\/+$/, '');
        if (origin) {
            headers['Origin'] = origin;
        }

        try {
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), 10000);

            const response = await fetch(url, {
                method: 'POST',
                headers,
                body: JSON.stringify({ username, password }),
                signal: controller.signal
            });
            clearTimeout(timeoutId);

            if (!response.ok) {
                const errorData = await response.json().catch(() => ({}));
                console.error(`Auth API error [HTTP ${response.status}]:`, errorData.message || errorData.error || response.statusText);
                return null;
            }

            const data = await response.json();

            if (data && data.success && data.user) {
                const displayName = data.user.displayName || data.user.username || username;
                const nameParts = displayName.trim().split(/\s+/);
                const firstName = nameParts[0] || '';
                const lastName = nameParts.length > 1 ? nameParts[nameParts.length - 1] : '';

                return {
                    username: data.user.username || username,
                    email: data.user.email || `${username}@mail.islagaia.pt`,
                    displayName: displayName,
                    firstName: firstName,
                    lastName: lastName,
                    telephoneNumber: '',
                    groups: []
                };
            }

            return null;
        } catch (err) {
            console.error('Auth API authentication failed:', err.message);
            return null;
        }
    }

    /**
     * Valida apenas credenciais (sem buscar dados extra)
     */
    async validateCredentials(username, password, clientOrigin = null) {
        const user = await this.authenticate(username, password, clientOrigin);
        return Boolean(user);
    }

    /**
     * Pesquisa utilizadores (não suportado na REST API atual)
     */
    async searchUsersByTerm(searchTerm) {
        return [];
    }

    /**
     * Obtém utilizador via conta de serviço sem password (não suportado na REST API atual)
     */
    async getUserByServiceAccount(username) {
        return null;
    }

    /**
     * Testa conexão com servidor de autenticação (GET /health)
     */
    async testConnection() {
        const url = `${this.baseUrl}/health`;
        try {
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), 5000);

            const response = await fetch(url, {
                method: 'GET',
                signal: controller.signal
            });
            clearTimeout(timeoutId);

            if (response.ok) {
                const data = await response.json();
                if (data && data.status === 'healthy') {
                    console.log('Auth API connection successful (healthy)');
                    return true;
                }
            }
            console.error('Auth API connection test failed:', response.status);
            return false;
        } catch (err) {
            console.error('Auth API connection test error:', err.message);
            return false;
        }
    }
}

module.exports = new LDAPService();
