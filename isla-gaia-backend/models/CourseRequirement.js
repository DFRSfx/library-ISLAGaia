const pool = require('../config/database');

class CourseRequirement {
    // Criar novo requisito de livro para disciplina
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

    // Buscar requisitos por professor
    static async findByProfessorId(professorId, filters = {}) {
        let query = `
            SELECT
                cr.*,
                b.titulo,
                b.isbn,
                b.tipo,
                b.stock,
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

        const [rows] = await pool.execute(query, params);
        return rows;
    }

    // Buscar todos os requisitos (para biblioteca/admin)
    static async findAll(filters = {}) {
        let query = `
            SELECT
                cr.*,
                u.nome as professor_name,
                u.email as professor_email,
                u.numero_interno as professor_number,
                b.titulo,
                b.isbn,
                b.tipo,
                b.stock,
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

        const [rows] = await pool.execute(query, params);
        return rows;
    }

    // Buscar por ID
    static async findById(id) {
        const [rows] = await pool.execute(
            `SELECT
                cr.*,
                u.nome as professor_name,
                u.email as professor_email,
                b.titulo,
                b.isbn,
                b.tipo,
                b.stock
            FROM course_requirements cr
            JOIN users u ON cr.professor_id = u.id
            JOIN books b ON cr.book_id = b.id
            WHERE cr.id = ?`,
            [id]
        );
        return rows[0];
    }

    // Atualizar status (para biblioteca aprovar/rejeitar)
    static async updateStatus(id, status) {
        await pool.execute(
            'UPDATE course_requirements SET status = ?, updated_at = NOW() WHERE id = ?',
            [status, id]
        );
    }

    // Atualizar requisito
    static async update(id, updates) {
        const fields = Object.keys(updates).map(key => `${key} = ?`).join(', ');
        const values = [...Object.values(updates), id];

        await pool.execute(
            `UPDATE course_requirements SET ${fields}, updated_at = NOW() WHERE id = ?`,
            values
        );
    }

    // Deletar requisito
    static async delete(id) {
        await pool.execute('DELETE FROM course_requirements WHERE id = ?', [id]);
    }

    // Estatísticas de requisitos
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
