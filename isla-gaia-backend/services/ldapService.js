const { Client } = require('ldapts');

class LDAPService {
    constructor() {
        this.config = {
            server: process.env.LDAP_SERVER,
            port: process.env.LDAP_PORT,
            baseDN: process.env.LDAP_BASE_DN,
            domain: process.env.LDAP_DOMAIN,
            bindUser: process.env.LDAP_BIND_USER,
            bindPassword: process.env.LDAP_BIND_PASSWORD,
            searchFilter: process.env.LDAP_SEARCH_FILTER || 'sAMAccountName'
        };
    }

    /**
     * Cria cliente LDAP
     */
    createClient() {
        return new Client({
            url: `ldap://${this.config.server}:${this.config.port}`,
            timeout: 5000,
            connectTimeout: 10000
        });
    }

    /**
     * Fecha a conexão sem lançar erro
     */
    async safeUnbind(client) {
        try {
            await client.unbind();
        } catch {
            // Ignora erros ao fechar a conexão
        }
    }

    /**
     * Normaliza um valor de atributo LDAP para string única
     */
    _one(value) {
        const v = Array.isArray(value) ? value[0] : value;
        return Buffer.isBuffer(v) ? v.toString('utf8') : v;
    }

    /**
     * Normaliza um valor de atributo LDAP para array de strings
     */
    _list(value) {
        if (value == null) return [];
        const arr = Array.isArray(value) ? value : [value];
        return arr.map(v => (Buffer.isBuffer(v) ? v.toString('utf8') : v));
    }

    /**
     * Autentica utilizador via LDAP
     * @param {string} username - Número de estudante (ex: a22307370)
     * @param {string} password - Password do utilizador
     * @returns {Promise<Object>} - Dados do utilizador do LDAP ou null
     */
    async authenticate(username, password) {
        const client = this.createClient();
        const userPrincipalName = `${username}@${this.config.domain}`;

        // Tenta bind direto com credenciais do utilizador
        try {
            await client.bind(userPrincipalName, password);
        } catch (err) {
            console.error('LDAP bind error:', err.message);
            await this.safeUnbind(client);
            return null; // Credenciais inválidas ou servidor inacessível
        }

        // Autenticação bem-sucedida, agora busca dados do utilizador
        try {
            return await this.searchUser(client, username);
        } catch (searchErr) {
            console.error('LDAP search error:', searchErr.message);
            // Retorna dados básicos se a pesquisa falhar mas o bind foi bem-sucedido
            return {
                username: username,
                email: `${username}@alunos.local`,
                displayName: username,
                firstName: '',
                lastName: '',
                groups: []
            };
        } finally {
            await this.safeUnbind(client);
        }
    }

    /**
     * Pesquisa dados do utilizador no LDAP
     * @param {Client} client - Cliente LDAP já autenticado
     * @param {string} username - Número de estudante
     * @returns {Promise<Object>} - Dados do utilizador
     */
    async searchUser(client, username) {
        const { searchEntries } = await client.search(this.config.baseDN, {
            filter: `(${this.config.searchFilter}=${username})`,
            scope: 'sub',
            attributes: ['sAMAccountName', 'mail', 'userPrincipalName', 'displayName', 'description', 'cn', 'givenName', 'sn', 'telephoneNumber', 'memberOf']
        });

        if (!searchEntries.length) {
            throw new Error('User not found in LDAP');
        }

        const obj = searchEntries[0];
        const one = (name) => this._one(obj[name]);

        const userPrincipalName = one('userPrincipalName');
        const mail = one('mail');

        // Debug logging for email extraction
        console.log('🔍 LDAP Email Debug:');
        console.log('   mail:', mail);
        console.log('   userPrincipalName:', userPrincipalName);
        console.log('   Final email will be:', userPrincipalName || mail || `${username}@alunos.local`);

        const userData = {
            username: one('sAMAccountName') || username,
            email: userPrincipalName || mail || `${username}@alunos.local`,
            displayName: one('displayName') || one('description') || one('givenName') || one('cn') || username,
            firstName: one('givenName') || '',
            lastName: one('sn') || '',
            telephoneNumber: one('telephoneNumber') || '',
            groups: this._list(obj.memberOf)
        };

        console.log('📧 Final userData.email:', userData.email);
        return userData;
    }

    /**
     * Valida apenas credenciais (sem buscar dados extra)
     * Mais rápido que authenticate()
     */
    async validateCredentials(username, password) {
        const client = this.createClient();
        const userPrincipalName = `${username}@${this.config.domain}`;

        try {
            await client.bind(userPrincipalName, password);
            return true;
        } catch {
            return false;
        } finally {
            await this.safeUnbind(client);
        }
    }

    /**
     * Pesquisa utilizadores no LDAP usando a conta de serviço (sem necessidade de password do utilizador)
     * @param {string} searchTerm - Termo de pesquisa (nome ou número interno)
     * @returns {Promise<Array>} - Lista de utilizadores encontrados
     */
    async searchUsersByTerm(searchTerm) {
        const ldapEnabled = process.env.LDAP_ENABLED === 'true';
        if (!ldapEnabled || !this.config.bindUser || !this.config.bindPassword) {
            return [];
        }

        // Sanitize: remove special LDAP filter chars to prevent injection
        const safeTerm = searchTerm.replace(/[*()\\\x00]/g, '');
        if (!safeTerm) return [];

        const client = this.createClient();
        const serviceAccount = `${this.config.bindUser}@${this.config.domain}`;

        try {
            await client.bind(serviceAccount, this.config.bindPassword);
        } catch (err) {
            console.error('LDAP service account bind error:', err.message);
            await this.safeUnbind(client);
            return [];
        }

        try {
            const { searchEntries } = await client.search(this.config.baseDN, {
                filter: `(|(sAMAccountName=*${safeTerm}*)(displayName=*${safeTerm}*))`,
                scope: 'sub',
                attributes: ['sAMAccountName', 'mail', 'userPrincipalName', 'displayName', 'givenName', 'sn', 'telephoneNumber']
            });

            return searchEntries
                .map(obj => {
                    const one = (name) => this._one(obj[name]);
                    const sAMAccountName = one('sAMAccountName');
                    if (!sAMAccountName) return null;
                    return {
                        username: sAMAccountName,
                        email: one('userPrincipalName') || one('mail') || `${sAMAccountName}@alunos.local`,
                        displayName: one('displayName') || one('givenName') || sAMAccountName,
                        firstName: one('givenName') || '',
                        lastName: one('sn') || '',
                        telephoneNumber: one('telephoneNumber') || '',
                        groups: []
                    };
                })
                .filter(Boolean)
                .slice(0, 10);
        } catch (err) {
            console.error('LDAP search error during searchUsersByTerm:', err.message);
            return [];
        } finally {
            await this.safeUnbind(client);
        }
    }

    /**
     * Obtém dados de um utilizador específico do LDAP usando a conta de serviço
     * @param {string} username - Número interno exato (ex: a22307370)
     * @returns {Promise<Object|null>} - Dados do utilizador ou null
     */
    async getUserByServiceAccount(username) {
        const ldapEnabled = process.env.LDAP_ENABLED === 'true';
        if (!ldapEnabled || !this.config.bindUser || !this.config.bindPassword) {
            return null;
        }

        const client = this.createClient();
        const serviceAccount = `${this.config.bindUser}@${this.config.domain}`;

        try {
            await client.bind(serviceAccount, this.config.bindPassword);
        } catch (err) {
            console.error('LDAP service account bind error:', err.message);
            await this.safeUnbind(client);
            return null;
        }

        try {
            return await this.searchUser(client, username);
        } catch {
            return null;
        } finally {
            await this.safeUnbind(client);
        }
    }

    /**
     * Testa conexão com servidor LDAP
     */
    async testConnection() {
        const client = this.createClient();
        try {
            await client.bind(`${this.config.bindUser}@${this.config.domain}`, this.config.bindPassword);
            console.log('LDAP connection successful');
            return true;
        } catch (err) {
            console.error('LDAP connection test failed:', err.message);
            return false;
        } finally {
            await this.safeUnbind(client);
        }
    }
}

module.exports = new LDAPService();
