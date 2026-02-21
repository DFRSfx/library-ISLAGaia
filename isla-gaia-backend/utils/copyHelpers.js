/**
 * Recomputes a book's availability status based on how many copies
 * are active (not currently on loan). Updates disponibilidade_status accordingly.
 * @param {Object} db - Database connection/pool
 * @param {number} bookId - The ID of the book to recompute
 */
async function recomputeBookAvailability(db, bookId) {
    const [[{ available }]] = await db.query(
        `SELECT COUNT(*) as available FROM copy c
         WHERE c.book_id = ? AND c.ativo = 1
         AND c.id NOT IN (
           SELECT l.copy_id FROM loan l WHERE l.estado IN ('activo', 'atrasado')
         )`,
        [bookId]
    );
    const status = available > 0 ? 'disponivel' : 'emprestado';
    await db.query(
        'UPDATE books SET disponibilidade_status = ? WHERE id = ?',
        [status, bookId]
    );
}

module.exports = { recomputeBookAvailability };
