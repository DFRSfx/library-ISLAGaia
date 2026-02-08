const express = require('express');
const { body, param, query, validationResult } = require('express-validator');
const { authenticateToken } = require('../middleware/auth');
const CourseRequirement = require('../models/CourseRequirement');
const Book = require('../models/Book');
const router = express.Router();

/**
 * Middleware to verify if the authenticated user has professor or admin role
 *
 * @middleware
 * @param {Object} req - Express request object
 * @param {Object} req.user - Authenticated user object
 * @param {string} req.user.role - User role (expected to be 'PROFESSOR' or 'ADMIN')
 * @param {Object} res - Express response object
 * @param {Function} next - Express next middleware function
 * @returns {void|Object} Returns 403 error if user is not professor or admin, otherwise calls next()
 * @description This middleware checks if the authenticated user has PROFESSOR or ADMIN role.
 * Allows both professors and admins to access professor-specific routes.
 * If user doesn't have required role, returns a 403 Forbidden error.
 */
const requireProfessor = (req, res, next) => {
    if (req.user.role !== 'PROFESSOR' && req.user.role !== 'ADMIN') {
        return res.status(403).json({ error: 'Acesso negado. Apenas professores podem criar requisitos.' });
    }
    next();
};

/**
 * Middleware to verify if the authenticated user has librarian or admin role
 *
 * @middleware
 * @param {Object} req - Express request object
 * @param {Object} req.user - Authenticated user object
 * @param {string} req.user.role - User role (expected to be 'LIBRARIAN' or 'ADMIN')
 * @param {Object} res - Express response object
 * @param {Function} next - Express next middleware function
 * @returns {void|Object} Returns 403 error if user is not librarian or admin, otherwise calls next()
 * @description This middleware checks if the authenticated user has LIBRARIAN or ADMIN role.
 * Used for routes that require librarian or administrator privileges.
 * If user doesn't have required role, returns a 403 Forbidden error.
 */
const requireLibrarianOrAdmin = (req, res, next) => {
    if (req.user.role !== 'LIBRARIAN' && req.user.role !== 'ADMIN') {
        return res.status(403).json({ error: 'Acesso negado. Apenas bibliotecários e administradores.' });
    }
    next();
};

/**
 * POST /api/course-requirements - Create a new book requirement for a course
 *
 * @route POST /api/course-requirements
 * @access Professor, Admin
 * @param {Object} req - Express request object
 * @param {number} req.body.book_id - Book ID for the requirement (required, min: 1)
 * @param {string} req.body.course_name - Course/subject name (required)
 * @param {string} [req.body.course_code] - Course code (optional)
 * @param {string} [req.body.semester] - Semester (e.g., "1st Semester", "Fall 2024")
 * @param {string} [req.body.academic_year] - Academic year (e.g., "2024/2025")
 * @param {number} [req.body.required_copies] - Number of copies required (min: 1)
 * @param {boolean} [req.body.is_mandatory] - Whether the book is mandatory for the course
 * @param {string} [req.body.notes] - Additional notes or comments
 * @param {Object} res - Express response object
 * @returns {Object} 201 - Course requirement created successfully
 * @returns {Object} 400 - Validation errors (missing required fields or invalid data)
 * @returns {Object} 403 - Forbidden (user is not professor or admin)
 * @returns {Object} 404 - Book not found
 * @returns {Object} 500 - Internal server error
 * @description Creates a new course book requirement.
 * Professors can request specific books for their courses, specifying quantity needed.
 * The requirement is created with 'pending' status and needs librarian approval.
 * Validates that the specified book exists before creating the requirement.
 * Automatically associates the requirement with the authenticated professor.
 *
 * @example
 * // Request body:
 * {
 *   "book_id": 123,
 *   "course_name": "Introduction to Computer Science",
 *   "course_code": "CS101",
 *   "semester": "Fall 2024",
 *   "academic_year": "2024/2025",
 *   "required_copies": 30,
 *   "is_mandatory": true,
 *   "notes": "Main textbook for the course"
 * }
 * // Response:
 * {
 *   "message": "Requisito de livro criado com sucesso",
 *   "requirementId": 456,
 *   "book": { "id": 123, "titulo": "Computer Science Fundamentals" }
 * }
 */
router.post('/', authenticateToken, requireProfessor, [
    body('book_id').isInt({ min: 1 }).withMessage('ID do livro é obrigatório'),
    body('course_name').trim().notEmpty().withMessage('Nome da disciplina é obrigatório'),
    body('course_code').optional().trim(),
    body('semester').optional().trim(),
    body('academic_year').optional().trim(),
    body('required_copies').optional().isInt({ min: 1 }),
    body('is_mandatory').optional().isBoolean(),
    body('notes').optional().trim()
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const {
            book_id,
            course_name,
            course_code,
            semester,
            academic_year,
            required_copies,
            is_mandatory,
            notes
        } = req.body;

        // Verificar se o livro existe
        const book = await Book.findById(book_id);
        if (!book) {
            return res.status(404).json({ error: 'Livro não encontrado' });
        }

        // Criar requisito
        const requirementId = await CourseRequirement.create({
            professor_id: req.user.id,
            book_id,
            course_name,
            course_code,
            semester,
            academic_year,
            required_copies,
            is_mandatory,
            notes
        });

        res.status(201).json({
            message: 'Requisito de livro criado com sucesso',
            requirementId,
            book: {
                id: book.id,
                titulo: book.titulo
            }
        });
    } catch (error) {
        console.error('Erro ao criar requisito:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

/**
 * GET /api/course-requirements/my-requirements - List authenticated professor's own requirements
 *
 * @route GET /api/course-requirements/my-requirements
 * @access Professor, Admin
 * @param {Object} req - Express request object
 * @param {string} [req.query.status] - Filter by status (pending, approved, rejected)
 * @param {string} [req.query.academic_year] - Filter by academic year
 * @param {string} [req.query.semester] - Filter by semester
 * @param {Object} res - Express response object
 * @returns {Object} 200 - List of professor's requirements with filtering applied
 * @returns {Object} 400 - Validation errors (invalid filter values)
 * @returns {Object} 403 - Forbidden (user is not professor or admin)
 * @returns {Object} 500 - Internal server error
 * @description Retrieves all course book requirements created by the authenticated professor.
 * Supports filtering by approval status, academic year, and semester.
 * Only returns requirements belonging to the authenticated professor.
 * Each requirement includes book details, course information, and approval status.
 *
 * @example
 * // Request: GET /api/course-requirements/my-requirements?status=pending&semester=Fall%202024
 * // Response:
 * {
 *   "data": [
 *     {
 *       "id": 1, "book_id": 123, "book_title": "CS Fundamentals",
 *       "course_name": "Intro to CS", "status": "pending",
 *       "required_copies": 30, "is_mandatory": true
 *     }
 *   ],
 *   "total": 1
 * }
 */
router.get('/my-requirements', authenticateToken, requireProfessor, [
    query('status').optional().isIn(['pending', 'approved', 'rejected']),
    query('academic_year').optional().trim(),
    query('semester').optional().trim()
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const filters = {
            status: req.query.status,
            academic_year: req.query.academic_year,
            semester: req.query.semester
        };

        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 20;
        const offset = (page - 1) * limit;

        const requirements = await CourseRequirement.findByProfessorId(req.user.id, filters, limit, offset);
        const total = await CourseRequirement.countByProfessorId(req.user.id, filters);

        res.json({
            data: requirements,
            pagination: {
                page,
                limit,
                total,
                totalPages: Math.ceil(total / limit)
            }
        });
    } catch (error) {
        console.error('Erro ao buscar requisitos:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

/**
 * GET /api/course-requirements/all - List all course requirements (for librarians/admins)
 *
 * @route GET /api/course-requirements/all
 * @access Librarian, Admin
 * @param {Object} req - Express request object
 * @param {string} [req.query.status] - Filter by status (pending, approved, rejected)
 * @param {string} [req.query.academic_year] - Filter by academic year
 * @param {string} [req.query.semester] - Filter by semester
 * @param {number} [req.query.professor_id] - Filter by professor ID
 * @param {Object} res - Express response object
 * @returns {Object} 200 - List of all requirements with filtering applied
 * @returns {Object} 400 - Validation errors (invalid filter values)
 * @returns {Object} 403 - Forbidden (user is not librarian or admin)
 * @returns {Object} 500 - Internal server error
 * @description Retrieves all course book requirements from all professors.
 * Only accessible to librarians and administrators.
 * Supports filtering by status, academic year, semester, and specific professor.
 * Used by library staff to review and approve professor book requests.
 * Each requirement includes professor details, book information, and request details.
 *
 * @example
 * // Request: GET /api/course-requirements/all?status=pending&academic_year=2024/2025
 * // Response:
 * {
 *   "data": [
 *     {
 *       "id": 1, "professor_id": 5, "professor_name": "Dr. Smith",
 *       "book_id": 123, "book_title": "CS Fundamentals",
 *       "course_name": "Intro to CS", "status": "pending",
 *       "required_copies": 30, "academic_year": "2024/2025"
 *     }
 *   ],
 *   "total": 1
 * }
 */
router.get('/all', authenticateToken, requireLibrarianOrAdmin, [
    query('status').optional().isIn(['pending', 'approved', 'rejected']),
    query('academic_year').optional().trim(),
    query('semester').optional().trim(),
    query('professor_id').optional().isInt()
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const filters = {
            status: req.query.status,
            academic_year: req.query.academic_year,
            semester: req.query.semester,
            professor_id: req.query.professor_id
        };

        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 20;
        const offset = (page - 1) * limit;

        const requirements = await CourseRequirement.findAll(filters, limit, offset);
        const total = await CourseRequirement.countAll(filters);

        res.json({
            data: requirements,
            pagination: {
                page,
                limit,
                total,
                totalPages: Math.ceil(total / limit)
            }
        });
    } catch (error) {
        console.error('Erro ao buscar requisitos:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

/**
 * GET /api/course-requirements/:id - Retrieve a specific course requirement by ID
 *
 * @route GET /api/course-requirements/:id
 * @access Authenticated users (professors can only view their own)
 * @param {Object} req - Express request object
 * @param {number} req.params.id - Course requirement ID
 * @param {Object} res - Express response object
 * @returns {Object} 200 - Course requirement details
 * @returns {Object} 400 - Validation errors (invalid ID format)
 * @returns {Object} 403 - Forbidden (professor trying to view another's requirement)
 * @returns {Object} 404 - Requirement not found
 * @returns {Object} 500 - Internal server error
 * @description Retrieves detailed information about a specific course book requirement.
 * Access control varies by role:
 * - Professors can only view their own requirements
 * - Librarians and admins can view all requirements
 * Returns complete requirement details including book info, course details, and status.
 *
 * @example
 * // Request: GET /api/course-requirements/456
 * // Response:
 * {
 *   "id": 456, "professor_id": 5, "professor_name": "Dr. Smith",
 *   "book_id": 123, "book_title": "CS Fundamentals",
 *   "course_name": "Intro to CS", "course_code": "CS101",
 *   "semester": "Fall 2024", "academic_year": "2024/2025",
 *   "required_copies": 30, "is_mandatory": true,
 *   "status": "pending", "notes": "Main textbook"
 * }
 */
router.get('/:id', authenticateToken, [
    param('id').isInt()
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const requirement = await CourseRequirement.findById(req.params.id);

        if (!requirement) {
            return res.status(404).json({ error: 'Requisito não encontrado' });
        }

        // Verificar permissões - professor só pode ver seus próprios requisitos
        if (req.user.role === 'PROFESSOR' && requirement.professor_id !== req.user.id) {
            return res.status(403).json({ error: 'Permissão negada' });
        }

        res.json(requirement);
    } catch (error) {
        console.error('Erro ao buscar requisito:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

/**
 * PUT /api/course-requirements/:id - Update a course requirement
 *
 * @route PUT /api/course-requirements/:id
 * @access Professor (own requirements only), Admin (all requirements)
 * @param {Object} req - Express request object
 * @param {number} req.params.id - Course requirement ID to update
 * @param {string} [req.body.course_name] - Updated course name
 * @param {string} [req.body.course_code] - Updated course code
 * @param {string} [req.body.semester] - Updated semester
 * @param {string} [req.body.academic_year] - Updated academic year
 * @param {number} [req.body.required_copies] - Updated number of copies required (min: 1)
 * @param {boolean} [req.body.is_mandatory] - Updated mandatory status
 * @param {string} [req.body.notes] - Updated notes
 * @param {Object} res - Express response object
 * @returns {Object} 200 - Requirement updated successfully
 * @returns {Object} 400 - Validation errors or no fields to update
 * @returns {Object} 403 - Forbidden (professor trying to update another's requirement)
 * @returns {Object} 404 - Requirement not found
 * @returns {Object} 500 - Internal server error
 * @description Updates an existing course book requirement.
 * Professors can only update their own requirements.
 * Admins can update any requirement.
 * Only updates fields that are provided in the request body (partial update).
 * Note: book_id cannot be changed; status must be updated via separate endpoint.
 *
 * @example
 * // Request to PUT /api/course-requirements/456
 * {
 *   "required_copies": 35,
 *   "notes": "Increased class size",
 *   "is_mandatory": true
 * }
 * // Response:
 * { "message": "Requisito atualizado com sucesso" }
 */
router.put('/:id', authenticateToken, requireProfessor, [
    param('id').isInt(),
    body('course_name').optional().trim().notEmpty(),
    body('course_code').optional().trim(),
    body('semester').optional().trim(),
    body('academic_year').optional().trim(),
    body('required_copies').optional().isInt({ min: 1 }),
    body('is_mandatory').optional().isBoolean(),
    body('notes').optional().trim()
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const requirement = await CourseRequirement.findById(req.params.id);

        if (!requirement) {
            return res.status(404).json({ error: 'Requisito não encontrado' });
        }

        // Verificar se é o professor dono do requisito
        if (requirement.professor_id !== req.user.id && req.user.role !== 'ADMIN') {
            return res.status(403).json({ error: 'Permissão negada' });
        }

        // Montar objeto de updates
        const updates = {};
        const allowedFields = ['course_name', 'course_code', 'semester', 'academic_year', 'required_copies', 'is_mandatory', 'notes'];

        allowedFields.forEach(field => {
            if (req.body[field] !== undefined) {
                updates[field] = req.body[field];
            }
        });

        if (Object.keys(updates).length === 0) {
            return res.status(400).json({ error: 'Nenhum campo para atualizar' });
        }

        await CourseRequirement.update(req.params.id, updates);

        res.json({ message: 'Requisito atualizado com sucesso' });
    } catch (error) {
        console.error('Erro ao atualizar requisito:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

/**
 * PATCH /api/course-requirements/:id/status - Update the approval status of a requirement
 *
 * @route PATCH /api/course-requirements/:id/status
 * @access Librarian, Admin
 * @param {Object} req - Express request object
 * @param {number} req.params.id - Course requirement ID
 * @param {string} req.body.status - New status (pending, approved, rejected) - required
 * @param {Object} res - Express response object
 * @returns {Object} 200 - Status updated successfully with new status
 * @returns {Object} 400 - Validation errors (invalid status value)
 * @returns {Object} 403 - Forbidden (user is not librarian or admin)
 * @returns {Object} 404 - Requirement not found
 * @returns {Object} 500 - Internal server error
 * @description Updates the approval status of a course book requirement.
 * Only librarians and admins can approve or reject requirements.
 * Status changes:
 * - 'pending': Initial state when professor creates requirement
 * - 'approved': Library accepts and will acquire/reserve the books
 * - 'rejected': Library cannot fulfill the request
 * This workflow helps library manage professor book requests and acquisition planning.
 *
 * @example
 * // Request to PATCH /api/course-requirements/456/status
 * { "status": "approved" }
 * // Response:
 * {
 *   "message": "Status atualizado com sucesso",
 *   "status": "approved"
 * }
 */
router.patch('/:id/status', authenticateToken, requireLibrarianOrAdmin, [
    param('id').isInt(),
    body('status').isIn(['pending', 'approved', 'rejected']).withMessage('Status inválido')
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const requirement = await CourseRequirement.findById(req.params.id);

        if (!requirement) {
            return res.status(404).json({ error: 'Requisito não encontrado' });
        }

        await CourseRequirement.updateStatus(req.params.id, req.body.status);

        res.json({
            message: 'Status atualizado com sucesso',
            status: req.body.status
        });
    } catch (error) {
        console.error('Erro ao atualizar status:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

/**
 * DELETE /api/course-requirements/:id - Delete a course requirement
 *
 * @route DELETE /api/course-requirements/:id
 * @access Professor (own requirements only), Admin (all requirements)
 * @param {Object} req - Express request object
 * @param {number} req.params.id - Course requirement ID to delete
 * @param {Object} res - Express response object
 * @returns {Object} 200 - Requirement deleted successfully
 * @returns {Object} 400 - Validation errors (invalid ID format)
 * @returns {Object} 403 - Forbidden (insufficient permissions)
 * @returns {Object} 404 - Requirement not found
 * @returns {Object} 500 - Internal server error
 * @description Permanently deletes a course book requirement.
 * Access control:
 * - Professors can only delete their own requirements
 * - Admins can delete any requirement
 * - Librarians cannot delete requirements (only update status)
 * Use case: Professor removes outdated or incorrect requirement.
 *
 * @example
 * // Request: DELETE /api/course-requirements/456
 * // Response:
 * { "message": "Requisito deletado com sucesso" }
 */
router.delete('/:id', authenticateToken, [
    param('id').isInt()
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const requirement = await CourseRequirement.findById(req.params.id);

        if (!requirement) {
            return res.status(404).json({ error: 'Requisito não encontrado' });
        }

        // Verificar permissões
        if (req.user.role === 'PROFESSOR' && requirement.professor_id !== req.user.id) {
            return res.status(403).json({ error: 'Permissão negada' });
        }

        if (req.user.role !== 'PROFESSOR' && req.user.role !== 'ADMIN') {
            return res.status(403).json({ error: 'Permissão negada' });
        }

        await CourseRequirement.delete(req.params.id);

        res.json({ message: 'Requisito deletado com sucesso' });
    } catch (error) {
        console.error('Erro ao deletar requisito:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

/**
 * GET /api/course-requirements/statistics/summary - Retrieve statistics about course requirements
 *
 * @route GET /api/course-requirements/statistics/summary
 * @access Librarian, Admin
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @returns {Object} 200 - Summary statistics about requirements
 * @returns {Object} 403 - Forbidden (user is not librarian or admin)
 * @returns {Object} 500 - Internal server error
 * @description Retrieves aggregate statistics about course book requirements.
 * Only accessible to librarians and administrators.
 * Provides overview metrics to help with acquisition planning and workload management.
 * Statistics may include:
 * - Total requirements by status (pending, approved, rejected)
 * - Total required copies across all approved requirements
 * - Breakdown by academic year and semester
 * - Most requested books
 * - Professors with most requirements
 *
 * @example
 * // Request: GET /api/course-requirements/statistics/summary
 * // Response:
 * {
 *   "total_requirements": 45,
 *   "by_status": { "pending": 12, "approved": 28, "rejected": 5 },
 *   "total_copies_required": 850,
 *   "by_academic_year": { "2024/2025": 30, "2023/2024": 15 },
 *   "most_requested_books": [...]
 * }
 */
router.get('/statistics/summary', authenticateToken, requireLibrarianOrAdmin, async (req, res) => {
    try {
        const stats = await CourseRequirement.getStatistics();
        res.json(stats);
    } catch (error) {
        console.error('Erro ao buscar estatísticas:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

module.exports = router;
