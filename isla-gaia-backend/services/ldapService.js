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

    /**s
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
        return new Promise((resolve) => {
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
                        console.error('LDAP search error:', searchErr.message);
                        client.unbind();
                        // Retorna dados básicos se a pesquisa falhar mas o bind foi bem-sucedido
                        resolve({
                            username: username,
                            email: `${username}@alunos.local`,
                            displayName: username,
                            firstName: '',
                            lastName: '',
                            groups: []
                        });
                    });
            });

            client.on('error', (err) => {
                console.error('LDAP client error:', err.message);
                // Don't reject, just resolve with null to allow fallback to local auth
                resolve(null);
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
                attributes: ['sAMAccountName', 'mail', 'userPrincipalName', 'displayName', 'description', 'cn', 'givenName', 'sn', 'telephoneNumber', 'memberOf']
            };

            client.search(this.config.baseDN, searchOptions, (err, res) => {
                if (err) {
                    return reject(err);
                }

                let userData = null;

                res.on('searchEntry', (entry) => {
                    // Helper function to get attribute value
                    const getAttr = (attrName) => {
                        const attr = entry.attributes?.find(a => a.type === attrName);
                        if (!attr) {
                            console.log(`   ⚠️  Attribute '${attrName}' not found`);
                            return null;
                        }
                        const values = attr.values || attr._vals || [];
                        const result = values.length === 1 ? values[0] : values;
                        console.log(`   ✅ Found '${attrName}':`, result);
                        return result;
                    };

                    // Try entry.object first (some LDAP implementations)
                    const obj = entry.object;
                    console.log('🔍 Checking entry.object:', obj ? 'exists' : 'empty');

                    if (obj && Object.keys(obj).length > 0) {
                        // Use entry.object if available
                        userData = {
                            username: obj.sAMAccountName || username,
                            email: obj.userPrincipalName || obj.mail || `${username}@alunos.local`,
                            displayName: obj.displayName || obj.description || obj.givenName || obj.cn || username,
                            firstName: obj.givenName || '',
                            lastName: obj.sn || '',
                            telephoneNumber: obj.telephoneNumber || '',
                            groups: obj.memberOf || []
                        };
                    } else if (entry.attributes && entry.attributes.length > 0) {
                        // Fall back to entry.attributes (more common in ldapjs)
                        const sAMAccountName = getAttr('sAMAccountName');
                        const mail = getAttr('mail');
                        const userPrincipalName = getAttr('userPrincipalName');
                        const displayName = getAttr('displayName');
                        const description = getAttr('description');
                        const cn = getAttr('cn');
                        const givenName = getAttr('givenName');
                        const sn = getAttr('sn');
                        const telephoneNumber = getAttr('telephoneNumber');
                        const memberOf = getAttr('memberOf');

                        // Debug logging for email extraction
                        console.log('🔍 LDAP Email Debug:');
                        console.log('   mail:', mail);
                        console.log('   userPrincipalName:', userPrincipalName);
                        console.log('   Final email will be:', userPrincipalName || mail || `${username}@alunos.local`);

                        userData = {
                            username: sAMAccountName || username,
                            email: userPrincipalName || mail || `${username}@alunos.local`,
                            displayName: displayName || description || givenName || cn || username,
                            firstName: givenName || '',
                            lastName: sn || '',
                            telephoneNumber: telephoneNumber || '',
                            groups: Array.isArray(memberOf) ? memberOf : (memberOf ? [memberOf] : [])
                        };

                        console.log('📧 Final userData.email:', userData.email);
                    } else {
                        console.warn('LDAP search entry has no usable data');
                        return;
                    }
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

        return new Promise((resolve) => {
            const client = this.createClient();
            const serviceAccount = `${this.config.bindUser}@${this.config.domain}`;

            client.bind(serviceAccount, this.config.bindPassword, (err) => {
                if (err) {
                    console.error('LDAP service account bind error:', err.message);
                    client.unbind();
                    return resolve([]);
                }

                const searchOptions = {
                    filter: `(|(sAMAccountName=*${safeTerm}*)(displayName=*${safeTerm}*))`,
                    scope: 'sub',
                    attributes: ['sAMAccountName', 'mail', 'userPrincipalName', 'displayName', 'givenName', 'sn', 'telephoneNumber'],
                    sizeLimit: 10
                };

                const results = [];

                client.search(this.config.baseDN, searchOptions, (searchErr, res) => {
                    if (searchErr) {
                        client.unbind();
                        return resolve([]);
                    }

                    res.on('searchEntry', (entry) => {
                        try {
                            const obj = entry.object;
                            if (obj && Object.keys(obj).length > 0) {
                                results.push({
                                    username: obj.sAMAccountName,
                                    email: obj.userPrincipalName || obj.mail || `${obj.sAMAccountName}@alunos.local`,
                                    displayName: obj.displayName || obj.givenName || obj.sAMAccountName,
                                    firstName: obj.givenName || '',
                                    lastName: obj.sn || '',
                                    telephoneNumber: obj.telephoneNumber || '',
                                    groups: obj.memberOf || []
                                });
                            } else if (entry.attributes && entry.attributes.length > 0) {
                                const getAttr = (name) => {
                                    const attr = entry.attributes.find(a => a.type === name);
                                    if (!attr) return null;
                                    const vals = attr.values || attr._vals || [];
                                    return vals.length === 1 ? vals[0] : vals;
                                };
                                const sAMAccountName = getAttr('sAMAccountName');
                                if (sAMAccountName) {
                                    results.push({
                                        username: sAMAccountName,
                                        email: getAttr('userPrincipalName') || getAttr('mail') || `${sAMAccountName}@alunos.local`,
                                        displayName: getAttr('displayName') || getAttr('givenName') || sAMAccountName,
                                        firstName: getAttr('givenName') || '',
                                        lastName: getAttr('sn') || '',
                                        telephoneNumber: getAttr('telephoneNumber') || '',
                                        groups: []
                                    });
                                }
                            }
                        } catch (parseErr) {
                            console.error('LDAP entry parse error:', parseErr.message);
                        }
                    });

                    res.on('error', () => {
                        client.unbind();
                        resolve(results);
                    });

                    res.on('end', () => {
                        client.unbind();
                        resolve(results);
                    });
                });
            });

            client.on('error', (err) => {
                console.error('LDAP client error during search:', err.message);
                resolve([]);
            });
        });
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

        return new Promise((resolve) => {
            const client = this.createClient();
            const serviceAccount = `${this.config.bindUser}@${this.config.domain}`;

            client.bind(serviceAccount, this.config.bindPassword, (err) => {
                if (err) {
                    console.error('LDAP service account bind error:', err.message);
                    client.unbind();
                    return resolve(null);
                }

                this.searchUser(client, username)
                    .then(userData => {
                        client.unbind();
                        resolve(userData);
                    })
                    .catch(() => {
                        client.unbind();
                        resolve(null);
                    });
            });

            client.on('error', (err) => {
                console.error('LDAP client error during getUserByServiceAccount:', err.message);
                resolve(null);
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
