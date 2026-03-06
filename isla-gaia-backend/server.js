require('dotenv').config();
const app = require('./app');

const PORT = process.env.PORT || 3000;

// Iniciar servidor
app.listen(PORT, () => {
    console.log(`\nServidor a correr na porta ${PORT}`);
    console.log(`🔗 Base de dados: ${process.env.DB_NAME}`);
});
