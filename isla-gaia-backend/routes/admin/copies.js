const express = require('express');
const { param, body, validationResult } = require('express-validator');
const db = require('../../config/database');
const { recomputeBookAvailability } = require('../../utils/copyHelpers');

const router = express.Router();

/**
 * GET /api/admin/books/:id/copies - List all copies for a book
 *
 * @route GET /api/admin/books/:id/copies
 * @access Admin, Librarian
 */
router.get('/books/:id/copies', [
    param('id').isInt({ min: 1 })
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const bookId = parseInt(req.params.id);
        const [copies] = await db.query(
            `SELECT c.id, c.book_id, c.codigo_exemplar, c.estado, c.notas_condicao,
                    c.ativo,
                    (SELECT COUNT(*) FROM loan l WHERE l.copy_id = c.id AND l.estado IN ('activo','atrasado')) as has_active_loan
             FROM copy c
             WHERE c.book_id = ?
             ORDER BY c.id ASC`,
            [bookId]
        );

        res.json(copies);
    } catch (error) {
        console.error('Erro ao listar exemplares:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

/**
 * POST /api/admin/books/:id/copies - Create a new copy for a book
 *
 * @route POST /api/admin/books/:id/copies
 * @access Admin, Librarian
 */
router.post('/books/:id/copies', [
    param('id').isInt({ min: 1 }),
    body('estado').optional().isIn(['novo', 'bom', 'aceitavel', 'danificado', 'perdido']),
    body('notas_condicao').optional().custom((v) => v === null || typeof v === 'string')
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const bookId = parseInt(req.params.id);
        const { estado = 'bom', notas_condicao = null } = req.body;

        const [[book]] = await db.query('SELECT codigo FROM books WHERE id = ?', [bookId]);
        if (!book) {
            return res.status(404).json({ error: 'Livro não encontrado' });
        }

        const [[{ count }]] = await db.query('SELECT COUNT(*) as count FROM copy WHERE book_id = ?', [bookId]);
        const copyNumber = count + 1;
        const codigoExemplar = `${book.codigo}-${copyNumber}`;

        const [result] = await db.query(
            `INSERT INTO copy (book_id, codigo_exemplar, estado, notas_condicao, ativo)
             VALUES (?, ?, ?, ?, TRUE)`,
            [bookId, codigoExemplar, estado, notas_condicao]
        );

        await recomputeBookAvailability(db, bookId);

        res.status(201).json({ id: result.insertId, codigo_exemplar: codigoExemplar });
    } catch (error) {
        console.error('Erro ao criar exemplar:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

/**
 * PUT /api/admin/copies/:id - Update a copy
 *
 * @route PUT /api/admin/copies/:id
 * @access Admin, Librarian
 */
router.put('/copies/:id', [
    param('id').isInt({ min: 1 }),
    body('estado').optional().isIn(['novo', 'bom', 'aceitavel', 'danificado', 'perdido']),
    body('notas_condicao').optional().custom((v) => v === null || typeof v === 'string'),
    body('ativo').optional().isBoolean()
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const copyId = parseInt(req.params.id);
        const { estado, notas_condicao, ativo } = req.body;

        const [[copy]] = await db.query('SELECT book_id FROM copy WHERE id = ?', [copyId]);
        if (!copy) {
            return res.status(404).json({ error: 'Exemplar não encontrado' });
        }

        const fields = [];
        const values = [];
        if (estado !== undefined) { fields.push('estado = ?'); values.push(estado); }
        if (notas_condicao !== undefined) { fields.push('notas_condicao = ?'); values.push(notas_condicao); }
        if (ativo !== undefined) { fields.push('ativo = ?'); values.push(ativo ? 1 : 0); }

        if (fields.length === 0) {
            return res.status(400).json({ error: 'Nenhum campo para atualizar' });
        }

        values.push(copyId);
        await db.query(`UPDATE copy SET ${fields.join(', ')} WHERE id = ?`, values);

        if (ativo !== undefined) {
            await recomputeBookAvailability(db, copy.book_id);
        }

        res.json({ message: 'Exemplar atualizado com sucesso' });
    } catch (error) {
        console.error('Erro ao atualizar exemplar:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

/**
 * DELETE /api/admin/copies/:id - Delete a copy (only if no active loans)
 *
 * @route DELETE /api/admin/copies/:id
 * @access Admin, Librarian
 */
router.delete('/copies/:id', [
    param('id').isInt({ min: 1 })
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const copyId = parseInt(req.params.id);
        const [[copy]] = await db.query('SELECT book_id FROM copy WHERE id = ?', [copyId]);
        if (!copy) {
            return res.status(404).json({ error: 'Exemplar não encontrado' });
        }

        const [[{ activeLoans }]] = await db.query(
            `SELECT COUNT(*) as activeLoans FROM loan WHERE copy_id = ? AND estado IN ('activo','atrasado')`,
            [copyId]
        );
        if (activeLoans > 0) {
            return res.status(400).json({ error: 'Não é possível eliminar um exemplar com empréstimo ativo' });
        }

        await db.query('DELETE FROM copy WHERE id = ?', [copyId]);
        await recomputeBookAvailability(db, copy.book_id);

        res.json({ message: 'Exemplar eliminado com sucesso' });
    } catch (error) {
        console.error('Erro ao eliminar exemplar:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

module.exports = router;
