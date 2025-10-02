const bcrypt = require('bcrypt');
const mysql = require('mysql2/promise');

async function updatePasswords() {
    const pool = mysql.createPool({
        host: 'localhost',
        user: 'root',
        password: '',
        database: 'isla_gaia_library',
        waitForConnections: true,
        connectionLimit: 10,
        queueLimit: 0
    });

    try {
        // Hash all passwords
        const adminHash = await bcrypt.hash('admin123', 12);
        const librarianHash = await bcrypt.hash('librarian123', 12);
        const teacherHash = await bcrypt.hash('teacher123', 12);
        const studentHash = await bcrypt.hash('student123', 12);

        // Update passwords
        await pool.execute('UPDATE users SET password_hash = ? WHERE email = ?', [adminHash, 'admin@islagaia.pt']);
        await pool.execute('UPDATE users SET password_hash = ? WHERE email = ?', [librarianHash, 'bibliotecario@islagaia.pt']);
        await pool.execute('UPDATE users SET password_hash = ? WHERE email = ?', [teacherHash, 'docente@islagaia.pt']);
        await pool.execute('UPDATE users SET password_hash = ? WHERE email = ?', [studentHash, 'estudante@islagaia.pt']);
        await pool.execute('UPDATE users SET password_hash = ? WHERE email = ?', [studentHash, 'maria.silva@estudante.islagaia.pt']);

        console.log('✅ All passwords updated successfully!');
        console.log('Admin: admin@islagaia.pt / admin123');
        console.log('Librarian: bibliotecario@islagaia.pt / librarian123');
        console.log('Teacher: docente@islagaia.pt / teacher123');
        console.log('Student: estudante@islagaia.pt / student123');
        console.log('Student 2: maria.silva@estudante.islagaia.pt / student123');

    } catch (error) {
        console.error('Error updating passwords:', error);
    } finally {
        await pool.end();
    }
}

updatePasswords();