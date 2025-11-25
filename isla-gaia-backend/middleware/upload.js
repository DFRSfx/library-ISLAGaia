/**
 * File Upload Middleware Module using Multer
 * 
 * Configures file uploads for PDFs and images with validation and size limits
 * Stores files in separate directories based on file type
 * Implements security measures including file type validation and size limits
 */

const multer = require('multer');
const path = require('path');

/**
 * Multer disk storage configuration
 * Determines upload destination and filename based on field name
 * @type {multer.StorageEngine}
 * @property {Function} destination - Sets upload directory based on file type
 * @property {Function} filename - Generates unique filename with timestamp and random suffix
 */
const storage = multer.diskStorage({
    /**
     * Determines the destination directory for uploaded files
     * PDFs go to 'uploads/pdfs/', images go to 'uploads/imagens/'
     * @param {Object} req - Express request object
     * @param {Object} file - File object from multer
     * @param {string} file.fieldname - Form field name (pdf or imagens)
     * @param {Function} cb - Callback function(error, destination)
     */
    destination: (req, file, cb) => {
        if (file.fieldname === 'pdf') {
            cb(null, 'uploads/pdfs/');
        } else if (file.fieldname === 'imagens') {
            cb(null, 'uploads/imagens/');
        }
    },
    /**
     * Generates unique filename for uploaded files
     * Format: fieldname-timestamp-randomnumber.extension
     * @param {Object} req - Express request object
     * @param {Object} file - File object from multer
     * @param {string} file.originalname - Original filename from client
     * @param {Function} cb - Callback function(error, filename)
     * @example
     * // Generated filename: pdf-1701234567890-123456789.pdf
     */
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
    }
});

/**
 * File type validation filter
 * Validates MIME types to ensure only allowed file types are uploaded
 * PDFs must have 'application/pdf' MIME type
 * Images must have MIME type starting with 'image/'
 * @param {Object} req - Express request object
 * @param {Object} file - File object from multer
 * @param {string} file.fieldname - Form field name
 * @param {string} file.mimetype - MIME type of the uploaded file
 * @param {Function} cb - Callback function(error, accepted)
 * @throws {Error} If file type is not allowed or field is unrecognized
 */
const fileFilter = (req, file, cb) => {
    if (file.fieldname === 'pdf') {
        if (file.mimetype === 'application/pdf') {
            cb(null, true);
        } else {
            cb(new Error('Apenas ficheiros PDF são permitidos'), false);
        }
    } else if (file.fieldname === 'imagens') {
        if (file.mimetype.startsWith('image/')) {
            cb(null, true);
        } else {
            cb(new Error('Apenas imagens são permitidas'), false);
        }
    } else {
        cb(new Error('Campo de ficheiro não reconhecido'), false);
    }
};

/**
 * File size limits configuration
 * Reads from environment variable UPLOAD_MAX_SIZE or defaults to 50MB
 * Prevents DoS attacks via extremely large file uploads
 * @type {Object}
 * @property {number} fileSize - Maximum file size in bytes (default: 52428800 = 50MB)
 */
const limits = {
    fileSize: parseInt(process.env.UPLOAD_MAX_SIZE) || 50 * 1024 * 1024 // 50MB default
};

/**
 * Configured multer instance for file uploads
 * Combines storage configuration, file type validation, and size limits
 * @type {multer.Multer}
 * @example
 * // Single file upload
 * router.post('/upload-pdf', upload.single('pdf'), handler);
 * 
 * // Multiple files upload
 * router.post('/upload-images', upload.array('imagens', 5), handler);
 * 
 * // Multiple field types
 * router.post('/book', upload.fields([
 *   { name: 'pdf', maxCount: 1 },
 *   { name: 'imagens', maxCount: 5 }
 * ]), handler);
 */
const upload = multer({
    storage,
    fileFilter,
    limits
});

module.exports = upload;
