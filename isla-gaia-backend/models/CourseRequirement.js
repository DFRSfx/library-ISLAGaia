const pool = require('../config/database');

/**
 * CourseRequirement model for managing book requirements for academic courses
 * Professors can submit book requirements for their courses, which are then reviewed by library staff
 * Handles CRUD operations and status management for course book requirements
 */
class CourseRequirement {
    /**
     * Creates a new course book requirement
     * Initial status is set to 'pending' for library staff review
     * @param {Object} requirementData - The requirement data to create
     * @param {number} requirementData.professor_id - ID of the professor submitting the requirement
     * @param {number} requirementData.book_id - ID of the required book
     * @param {string} requirementData.course_name - Name of the course
     * @param {string} [requirementData.course_code] - Course code/identifier (optional)
     * @param {string} [requirementData.semester] - Semester (e.g., "1º Semestre", "2º Semestre") (optional)
     * @param {string} [requirementData.academic_year] - Academic year (e.g., "2023/2024") (optional)
     * @param {number} [requirementData.required_copies=1] - Number of copies needed (default: 1)
     * @param {boolean} [requirementData.is_mandatory=true] - Whether the book is mandatory or optional (default: true)
     * @param {string} [requirementData.notes] - Additional notes or justification (optional)
     * @returns {Promise<number>} The ID of the newly created requirement
     */
    static async create(requirementData) {
        const {
            professor_id,
            book_id,
            course_name,
            course_code,
            semester,
            academic_year,
            required_copies,
            is_mandatory,
            notes
        } = requirementData;

        const [result] = await pool.execute(
            `INSERT INTO course_requirements
            (professor_id, book_id, course_name, course_code, semester, academic_year, required_copies, is_mandatory, notes, status)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')`,
            [
                professor_id,
                book_id,
                course_name,
                course_code || null,
                semester || null,
                academic_year || null,
                required_copies || 1,
                is_mandatory !== undefined ? is_mandatory : true,
                notes || null
            ]
        );
        return result.insertId;
    }

    /**
     * Finds all book requirements submitted by a specific professor
     * Includes book details and author information
     * Supports filtering by status, academic year, and semester
     * @param {number} professorId - The ID of the professor
     * @param {Object} [filters={}] - Optional filters to apply
     * @param {string} [filters.status] - Filter by requirement status (pending, approved, rejected)
     * @param {string} [filters.academic_year] - Filter by academic year (e.g., "2023/2024")
     * @param {string} [filters.semester] - Filter by semester
     * @returns {Promise<Array<Object>>} Array of course requirements with book and author details
     * @property {string} titulo - Book title
     * @property {string} isbn - Book ISBN
     * @property {string} tipo - Resource type
     * @property {number} stock - Available stock
     * @property {string} authors - Comma-separated list of author names
     */
    static async findByProfessorId(professorId, filters = {}, limit = null, offset = null) {
        let query = `
            SELECT
                cr.*,
                b.titulo,
                b.isbn,
                b.tipo,
                (SELECT COUNT(*) FROM copy c WHERE c.book_id = b.id AND c.ativo = 1
                 AND c.id NOT IN (SELECT l2.copy_id FROM loan l2 WHERE l2.estado IN ('activo','atrasado'))
                ) as stock,
                GROUP_CONCAT(DISTINCT a.nome SEPARATOR ', ') as authors
            FROM course_requirements cr
            JOIN books b ON cr.book_id = b.id
            LEFT JOIN book_author ba ON b.id = ba.book_id
            LEFT JOIN authors a ON ba.author_id = a.id
            WHERE cr.professor_id = ?
        `;

        const params = [professorId];

        if (filters.status) {
            query += ' AND cr.status = ?';
            params.push(filters.status);
        }

        if (filters.academic_year) {
            query += ' AND cr.academic_year = ?';
            params.push(filters.academic_year);
        }

        if (filters.semester) {
            query += ' AND cr.semester = ?';
            params.push(filters.semester);
        }

        query += ' GROUP BY cr.id ORDER BY cr.created_at DESC';

        // Add pagination if provided
        if (limit !== null && offset !== null) {
            query += ' LIMIT ? OFFSET ?';
            params.push(limit, offset);
        }

        const [rows] = await pool.execute(query, params);
        return rows;
    }

    /**
     * Counts total course requirements for a professor (for pagination)
     * @param {number} professorId - ID of the professor
     * @param {Object} [filters={}] - Filters to apply (same as findByProfessorId)
     * @returns {Promise<number>} Total count of matching requirements
     */
    static async countByProfessorId(professorId, filters = {}) {
        let query = `SELECT COUNT(DISTINCT cr.id) as count
                     FROM course_requirements cr
                     WHERE cr.professor_id = ?`;

        const params = [professorId];

        if (filters.status) {
            query += ' AND cr.status = ?';
            params.push(filters.status);
        }

        if (filters.academic_year) {
            query += ' AND cr.academic_year = ?';
            params.push(filters.academic_year);
        }

        if (filters.semester) {
            query += ' AND cr.semester = ?';
            params.push(filters.semester);
        }

        const [rows] = await pool.execute(query, params);
        return rows[0]?.count || 0;
    }

    /**
     * Retrieves all course book requirements across all professors
     * Used by library staff and administrators to view and manage all requirements
     * Includes professor information, book details, and author information
     * Supports filtering by status, academic year, semester, and professor
     * @param {Object} [filters={}] - Optional filters to apply
     * @param {string} [filters.status] - Filter by requirement status (pending, approved, rejected)
     * @param {string} [filters.academic_year] - Filter by academic year
     * @param {string} [filters.semester] - Filter by semester
     * @param {number} [filters.professor_id] - Filter by specific professor ID
     * @returns {Promise<Array<Object>>} Array of all course requirements with full details
     * @property {string} professor_name - Professor's name
     * @property {string} professor_email - Professor's email
     * @property {string} professor_number - Professor's internal number
     * @property {string} titulo - Book title
     * @property {string} isbn - Book ISBN
     * @property {string} tipo - Resource type
     * @property {number} stock - Available stock
     * @property {string} authors - Comma-separated list of author names
     */
    static async findAll(filters = {}, limit = null, offset = null) {
        let query = `
            SELECT
                cr.*,
                u.nome as professor_name,
                u.email as professor_email,
                u.numero_interno as professor_number,
                b.titulo,
                b.isbn,
                b.tipo,
                (SELECT COUNT(*) FROM copy c WHERE c.book_id = b.id AND c.ativo = 1
                 AND c.id NOT IN (SELECT l2.copy_id FROM loan l2 WHERE l2.estado IN ('activo','atrasado'))
                ) as stock,
                GROUP_CONCAT(DISTINCT a.nome SEPARATOR ', ') as authors
            FROM course_requirements cr
            JOIN users u ON cr.professor_id = u.id
            JOIN books b ON cr.book_id = b.id
            LEFT JOIN book_author ba ON b.id = ba.book_id
            LEFT JOIN authors a ON ba.author_id = a.id
            WHERE 1=1
        `;

        const params = [];

        if (filters.status) {
            query += ' AND cr.status = ?';
            params.push(filters.status);
        }

        if (filters.academic_year) {
            query += ' AND cr.academic_year = ?';
            params.push(filters.academic_year);
        }

        if (filters.semester) {
            query += ' AND cr.semester = ?';
            params.push(filters.semester);
        }

        if (filters.professor_id) {
            query += ' AND cr.professor_id = ?';
            params.push(filters.professor_id);
        }

        query += ' GROUP BY cr.id ORDER BY cr.created_at DESC';

        // Add pagination if provided
        if (limit !== null && offset !== null) {
            query += ' LIMIT ? OFFSET ?';
            params.push(limit, offset);
        }

        const [rows] = await pool.execute(query, params);
        return rows;
    }

    /**
     * Counts total course requirements across all professors (for pagination)
     * @param {Object} [filters={}] - Filters to apply (same as findAll)
     * @returns {Promise<number>} Total count of matching requirements
     */
    static async countAll(filters = {}) {
        let query = `SELECT COUNT(DISTINCT cr.id) as count
                     FROM course_requirements cr
                     WHERE 1=1`;

        const params = [];

        if (filters.status) {
            query += ' AND cr.status = ?';
            params.push(filters.status);
        }

        if (filters.academic_year) {
            query += ' AND cr.academic_year = ?';
            params.push(filters.academic_year);
        }

        if (filters.semester) {
            query += ' AND cr.semester = ?';
            params.push(filters.semester);
        }

        if (filters.professor_id) {
            query += ' AND cr.professor_id = ?';
            params.push(filters.professor_id);
        }

        const [rows] = await pool.execute(query, params);
        return rows[0]?.count || 0;
    }

    /**
     * Finds a specific course requirement by its ID
     * Includes professor information and book details
     * @param {number} id - The unique identifier of the course requirement
     * @returns {Promise<Object|undefined>} Course requirement object with full details if found, undefined otherwise
     * @property {string} professor_name - Professor's name
     * @property {string} professor_email - Professor's email
     * @property {string} titulo - Book title
     * @property {string} isbn - Book ISBN
     * @property {string} tipo - Resource type
     * @property {number} stock - Available stock
     */
    static async findById(id) {
        const [rows] = await pool.execute(
            `SELECT
                cr.*,
                u.nome as professor_name,
                u.email as professor_email,
                b.titulo,
                b.isbn,
                b.tipo,
                (SELECT COUNT(*) FROM copy c WHERE c.book_id = b.id AND c.ativo = 1
                 AND c.id NOT IN (SELECT l2.copy_id FROM loan l2 WHERE l2.estado IN ('activo','atrasado'))
                ) as stock
            FROM course_requirements cr
            JOIN users u ON cr.professor_id = u.id
            JOIN books b ON cr.book_id = b.id
            WHERE cr.id = ?`,
            [id]
        );
        return rows[0];
    }

    /**
     * Updates the status of a course requirement
     * Used by library staff to approve or reject professor book requests
     * Automatically updates the updated_at timestamp
     * @param {number} id - The ID of the course requirement to update
     * @param {string} status - The new status (pending, approved, rejected)
     * @returns {Promise<void>}
     */
    static async updateStatus(id, status) {
        await pool.execute(
            'UPDATE course_requirements SET status = ?, updated_at = NOW() WHERE id = ?',
            [status, id]
        );
    }

    /**
     * Updates a course requirement with any provided fields
     * Accepts dynamic field updates and automatically updates the updated_at timestamp
     * @param {number} id - The ID of the course requirement to update
     * @param {Object} updates - Object containing field-value pairs to update
     * @param {string} [updates.course_name] - Updated course name
     * @param {string} [updates.course_code] - Updated course code
     * @param {string} [updates.semester] - Updated semester
     * @param {string} [updates.academic_year] - Updated academic year
     * @param {number} [updates.required_copies] - Updated number of required copies
     * @param {boolean} [updates.is_mandatory] - Updated mandatory status
     * @param {string} [updates.notes] - Updated notes
     * @param {string} [updates.status] - Updated status
     * @returns {Promise<void>}
     */
    static async update(id, updates) {
        const fields = Object.keys(updates).map(key => `${key} = ?`).join(', ');
        const values = [...Object.values(updates), id];

        await pool.execute(
            `UPDATE course_requirements SET ${fields}, updated_at = NOW() WHERE id = ?`,
            values
        );
    }

    /**
     * Deletes a course requirement from the database
     * Permanently removes the requirement record
     * @param {number} id - The ID of the course requirement to delete
     * @returns {Promise<void>}
     */
    static async delete(id) {
        await pool.execute('DELETE FROM course_requirements WHERE id = ?', [id]);
    }

    /**
     * Retrieves statistical summary of all course requirements
     * Provides aggregate data for administrative reporting and dashboard
     * @returns {Promise<Object>} Statistics object with requirement counts and totals
     * @property {number} total - Total number of requirements
     * @property {number} pending - Number of pending requirements awaiting review
     * @property {number} approved - Number of approved requirements
     * @property {number} rejected - Number of rejected requirements
     * @property {number} mandatory - Number of mandatory book requirements
     * @property {number} total_copies_requested - Total number of copies requested across all requirements
     */
    static async getStatistics() {
        const [stats] = await pool.execute(`
            SELECT
                COUNT(*) as total,
                SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pending,
                SUM(CASE WHEN status = 'approved' THEN 1 ELSE 0 END) as approved,
                SUM(CASE WHEN status = 'rejected' THEN 1 ELSE 0 END) as rejected,
                SUM(CASE WHEN is_mandatory = TRUE THEN 1 ELSE 0 END) as mandatory,
                SUM(required_copies) as total_copies_requested
            FROM course_requirements
        `);
        return stats[0];
    }
}

module.exports = CourseRequirement;
