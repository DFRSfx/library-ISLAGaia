const express = require('express');
const { body, param, query, validationResult } = require('express-validator');
const { authenticateToken } = require('../middleware/auth');
const CourseRequirement = require('../models/CourseRequirement');
const Book = require('../models/Book');
const router = express.Router();

// Middleware para verificar se é professor
const requireProfessor = (req, res, next) => {
    if (req.user.role !== 'PROFESSOR' && req.user.role !== 'ADMIN') {
        return res.status(403).json({ error: 'Acesso negado. Apenas professores podem criar requisitos.' });
    }
    next();
};

// Middleware para verificar se é bibliotecário ou admin
const requireLibrarianOrAdmin = (req, res, next) => {
    if (req.user.role !== 'LIBRARIAN' && req.user.role !== 'ADMIN') {
        return res.status(403).json({ error: 'Acesso negado. Apenas bibliotecários e administradores.' });
    }
    next();
};

// Criar novo requisito de livro para disciplina (Professores)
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

// Listar requisitos do professor autenticado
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

        const requirements = await CourseRequirement.findByProfessorId(req.user.id, filters);

        res.json({
            data: requirements,
            total: requirements.length
        });
    } catch (error) {
        console.error('Erro ao buscar requisitos:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

// Listar todos os requisitos (Bibliotecários/Admins)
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

        const requirements = await CourseRequirement.findAll(filters);

        res.json({
            data: requirements,
            total: requirements.length
        });
    } catch (error) {
        console.error('Erro ao buscar requisitos:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

// Buscar requisito por ID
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

// Atualizar requisito (Professor - apenas seus próprios)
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

// Atualizar status do requisito (Bibliotecários/Admins)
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

// Deletar requisito (Professor - apenas seus próprios, ou Admin)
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

// Estatísticas de requisitos (Bibliotecários/Admins)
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
