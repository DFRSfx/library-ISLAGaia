const pool = require('../config/database');

/**
 * User model for managing user accounts
 * Handles CRUD operations for users including students, librarians, and admins
 * Supports user authentication, profile management, and role-based access
 */
class User {
    /**
     * Finds a user by their unique ID
     * @param {number} id - The unique identifier of the user
     * @returns {Promise<Object|undefined>} User object if found, undefined otherwise
     * @property {number} id - User's unique identifier
     * @property {string} nome - User's full name
     * @property {string} email - User's email address
     * @property {string} password_hash - Hashed password
     * @property {string} role - User role (STUDENT, LIBRARIAN, ADMIN)
     * @property {string} numero_interno - Internal ID number
     * @property {string} estado - Account status (activo, inactivo, bloqueado)
     * @property {string} profile_img - Profile image (base64 or URL)
     */
    static async findById(id) {
        const [rows] = await pool.execute(
            'SELECT * FROM users WHERE id = ?',
            [id]
        );
        return rows[0];
    }

    /**
     * Finds a user by their email address
     * Used for authentication and login purposes
     * @param {string} email - The email address to search for
     * @returns {Promise<Object|undefined>} User object if found, undefined otherwise
     */
    static async findByEmail(email) {
        const [rows] = await pool.execute(
            'SELECT * FROM users WHERE email = ?',
            [email]
        );
        return rows[0];
    }

    /**
     * Creates a new user account
     * Password must be hashed before calling this method
     * @param {Object} userData - The user data to create
     * @param {string} userData.nome - User's full name
     * @param {string} userData.email - User's email address (must be unique)
     * @param {string} userData.password_hash - Hashed password (use bcrypt)
     * @param {string} userData.role - User role (STUDENT, LIBRARIAN, ADMIN)
     * @param {string} userData.numero_interno - Internal ID number
     * @returns {Promise<number>} The ID of the newly created user
     */
    static async create(userData) {
        const { nome, email, password_hash, role, numero_interno } = userData;
        const [result] = await pool.execute(
            'INSERT INTO users (nome, email, password_hash, role, numero_interno) VALUES (?, ?, ?, ?, ?)',
            [nome, email, password_hash, role, numero_interno]
        );
        return result.insertId;
    }

    /**
     * Updates a user's information
     * Accepts dynamic field updates (only provided fields are updated)
     * @param {number} id - The ID of the user to update
     * @param {Object} userData - Object containing field-value pairs to update
     * @param {string} [userData.nome] - Updated name
     * @param {string} [userData.email] - Updated email
     * @param {string} [userData.password_hash] - Updated password hash
     * @param {string} [userData.role] - Updated role
     * @param {string} [userData.numero_interno] - Updated internal number
     * @param {string} [userData.phonenumber] - Updated phone number
     * @param {string} [userData.estado] - Updated account status
     * @param {string} [userData.profile_img] - Updated profile image
     * @returns {Promise<void>}
     */
    static async update(id, userData) {
        const allowedColumns = new Set([
            'nome',
            'email',
            'password_hash',
            'role',
            'numero_interno',
            'phonenumber',
            'estado',
            'profile_img',
            'language'
        ]);
        const keys = Object.keys(userData).filter(key => allowedColumns.has(key));
        if (keys.length === 0) return;
        const fields = keys.map(key => `${key} = ?`).join(', ');
        const values = [...keys.map(key => userData[key]), id];

        await pool.execute(
            `UPDATE users SET ${fields} WHERE id = ?`,
            values
        );
    }

    /**
     * Retrieves all users with optional filtering
     * Supports filtering by role and account status
     * @param {Object} [filters={}] - Optional filters to apply
     * @param {string} [filters.role] - Filter by user role (STUDENT, LIBRARIAN, ADMIN)
     * @param {string} [filters.estado] - Filter by account status (activo, inactivo, bloqueado)
     * @returns {Promise<Array<Object>>} Array of user objects matching the filters
     */
    static async findAll(filters = {}) {
        let query = 'SELECT * FROM users WHERE 1=1';
        const params = [];

        if (filters.role) {
            query += ' AND role = ?';
            params.push(filters.role);
        }

        if (filters.estado) {
            query += ' AND estado = ?';
            params.push(filters.estado);
        }

        const [rows] = await pool.execute(query, params);
        return rows;
    }

    // Adiciona este método à classe User
    static async findByNumeroInterno(numeroInterno) {
        const [rows] = await pool.execute(
            'SELECT * FROM users WHERE numero_interno = ? LIMIT 1',
            [numeroInterno]
        );
        return rows[0];
    }

    // Adiciona método para criar utilizador LDAP pela primeira vez
    static async createFromLDAP(ldapData) {
        // Clean phone number - remove spaces and special characters, keep only digits
        let cleanPhone = null;
        if (ldapData.telephoneNumber) {
            const phoneDigits = ldapData.telephoneNumber.replace(/\D/g, ''); // Remove non-digits
            cleanPhone = phoneDigits ? parseInt(phoneDigits, 10) : null;
        }

        const [result] = await pool.execute(
            `INSERT INTO users (numero_interno, email, nome, role, estado, password_hash, phonenumber, created_at, updated_at)
            VALUES (?, ?, ?, ?, 'activo', NULL, ?, NOW(), NOW())`,
            [
                ldapData.username,
                ldapData.email,
                ldapData.displayName,
                ldapData.role || 'STUDENT', // Role pode vir definido ou usa default
                cleanPhone
            ]
        );
        return this.findById(result.insertId);
    }


}

module.exports = User;
