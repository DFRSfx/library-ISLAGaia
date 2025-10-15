const multer = require('multer');
const path = require('path');

// Configuração de armazenamento
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        if (file.fieldname === 'pdf') {
            cb(null, 'uploads/pdfs/');
        } else if (file.fieldname === 'capa') {
            cb(null, 'uploads/capas/');
        }
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
    }
});

// Validação de tipos de ficheiro
const fileFilter = (req, file, cb) => {
    if (file.fieldname === 'pdf') {
        if (file.mimetype === 'application/pdf') {
            cb(null, true);
        } else {
            cb(new Error('Apenas ficheiros PDF são permitidos'), false);
        }
    } else if (file.fieldname === 'capa') {
        if (file.mimetype.startsWith('image/')) {
            cb(null, true);
        } else {
            cb(new Error('Apenas imagens são permitidas para a capa'), false);
        }
    } else {
        cb(new Error('Campo de ficheiro não reconhecido'), false);
    }
};

// Limites de tamanho
const limits = {
    fileSize: parseInt(process.env.UPLOAD_MAX_SIZE) || 50 * 1024 * 1024 // 50MB default
};

const upload = multer({
    storage,
    fileFilter,
    limits
});

module.exports = upload;
