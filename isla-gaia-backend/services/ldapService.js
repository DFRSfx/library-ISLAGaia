const ldap = require('ldapjs');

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
        return ldap.createClient({
            url: `ldap://${this.config.server}:${this.config.port}`,
            timeout: 5000,
            connectTimeout: 10000
        });
    }

    /**
     * Autentica utilizador via LDAP
     * @param {string} username - Número de estudante (ex: a22307370)
     * @param {string} password - Password do utilizador
     * @returns {Promise<Object>} - Dados do utilizador do LDAP ou null
     */
    async authenticate(username, password) {
        return new Promise((resolve, reject) => {
            const client = this.createClient();
            const userPrincipalName = `${username}@${this.config.domain}`;

            // Tenta bind direto com credenciais do utilizador
            client.bind(userPrincipalName, password, (err) => {
                if (err) {
                    console.error('LDAP bind error:', err.message);
                    client.unbind();
                    return resolve(null); // Credenciais inválidas
                }

                // Autenticação bem-sucedida, agora busca dados do utilizador
                this.searchUser(client, username)
                    .then(userData => {
                        client.unbind();
                        resolve(userData);
                    })
                    .catch(searchErr => {
                        console.error('LDAP search error:', searchErr);
                        client.unbind();
                        resolve({ username }); // Retorna pelo menos o username
                    });
            });

            client.on('error', (err) => {
                console.error('LDAP client error:', err);
                reject(err);
            });
        });
    }

    /**
     * Pesquisa dados do utilizador no LDAP
     * @param {Object} client - Cliente LDAP já autenticado
     * @param {string} username - Número de estudante
     * @returns {Promise<Object>} - Dados do utilizador
     */
    searchUser(client, username) {
        return new Promise((resolve, reject) => {
            const searchOptions = {
                filter: `(${this.config.searchFilter}=${username})`,
                scope: 'sub',
                attributes: ['sAMAccountName', 'mail', 'displayName', 'givenName', 'sn', 'memberOf']
            };

            client.search(this.config.baseDN, searchOptions, (err, res) => {
                if (err) {
                    return reject(err);
                }

                let userData = null;

                res.on('searchEntry', (entry) => {
                    const obj = entry.object;
                    userData = {
                        username: obj.sAMAccountName,
                        email: obj.mail || `${username}@alunos.local`,
                        displayName: obj.displayName || obj.cn,
                        firstName: obj.givenName,
                        lastName: obj.sn,
                        groups: obj.memberOf || []
                    };
                });

                res.on('error', (err) => {
                    reject(err);
                });

                res.on('end', () => {
                    if (userData) {
                        resolve(userData);
                    } else {
                        reject(new Error('User not found in LDAP'));
                    }
                });
            });
        });
    }

    /**
     * Valida apenas credenciais (sem buscar dados extra)
     * Mais rápido que authenticate()
     */
    async validateCredentials(username, password) {
        return new Promise((resolve) => {
            const client = this.createClient();
            const userPrincipalName = `${username}@${this.config.domain}`;

            client.bind(userPrincipalName, password, (err) => {
                client.unbind();
                resolve(!err);
            });

            client.on('error', () => {
                resolve(false);
            });
        });
    }

    /**
     * Testa conexão com servidor LDAP
     */
    async testConnection() {
        return new Promise((resolve) => {
            const client = this.createClient();

            // Tenta bind com user de serviço
            client.bind(`${this.config.bindUser}@${this.config.domain}`, this.config.bindPassword, (err) => {
                client.unbind();
                if (err) {
                    console.error('LDAP connection test failed:', err);
                    resolve(false);
                } else {
                    console.log('LDAP connection successful');
                    resolve(true);
                }
            });

            client.on('error', (err) => {
                console.error('LDAP client error:', err);
                resolve(false);
            });
        });
    }
}

module.exports = new LDAPService();
