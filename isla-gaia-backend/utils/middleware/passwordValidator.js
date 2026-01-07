/**
 * Password Validator Module
 * 
 * Provides password strength validation and enforcement
 * Implements security best practices with minimum requirements:
 * - Minimum 8 characters, maximum 128 characters
 * - At least one uppercase letter, one lowercase letter
 * - At least one number and one special character
 */

/**
 * Validates if a password meets security requirements
 * Checks length, character types, and complexity requirements
 * @param {string} password - The password to validate
 * @returns {Object} Validation result object
 * @returns {boolean} returns.isValid - Whether the password passes all requirements
 * @returns {string[]} returns.errors - Array of error messages for failed requirements
 * @example
 * const result = validateStrongPassword('MyP@ssw0rd');
 * if (!result.isValid) {
 *   console.log(result.errors); // ['A senha deve ter no mínimo 8 caracteres']
 * }
 */
const validateStrongPassword = (password) => {
    const errors = [];

    // Mínimo 8 caracteres
    if (password.length < 8) {
        errors.push('A senha deve ter no mínimo 8 caracteres');
    }

    // Máximo 128 caracteres (prevenção de DoS)
    if (password.length > 128) {
        errors.push('A senha deve ter no máximo 128 caracteres');
    }

    // Pelo menos uma letra maiúscula
    if (!/[A-Z]/.test(password)) {
        errors.push('A senha deve conter pelo menos uma letra maiúscula');
    }

    // Pelo menos uma letra minúscula
    if (!/[a-z]/.test(password)) {
        errors.push('A senha deve conter pelo menos uma letra minúscula');
    }

    // Pelo menos um número
    if (!/\d/.test(password)) {
        errors.push('A senha deve conter pelo menos um número');
    }

    // Pelo menos um caractere especial
    if (!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) {
        errors.push('A senha deve conter pelo menos um caractere especial (!@#$%^&*()_+-=[]{};\':"|,.<>/?)');
    }

    return {
        isValid: errors.length === 0,
        errors
    };
};

/**
 * Middleware for validating password strength in password reset/change operations
 * Checks that passwords are provided, match, and meet security requirements
 * Should be used before processing password change requests
 * @param {Object} req - Express request object
 * @param {Object} req.body - Request body
 * @param {string} req.body.newPassword - The new password to validate
 * @param {string} req.body.confirmPassword - Password confirmation (must match newPassword)
 * @param {Object} res - Express response object
 * @param {Function} next - Express next middleware function
 * @returns {void}
 * @returns {400} If passwords are missing, don't match, or don't meet requirements
 */
const validatePasswordMiddleware = (req, res, next) => {
    const { newPassword, confirmPassword } = req.body;

    // Verificar se as senhas foram fornecidas
    if (!newPassword || !confirmPassword) {
        return res.status(400).json({
            success: false,
            message: 'Nova senha e confirmação são obrigatórias'
        });
    }

    // Verificar se as senhas coincidem
    if (newPassword !== confirmPassword) {
        return res.status(400).json({
            success: false,
            message: 'As senhas não coincidem'
        });
    }

    // Validar força da senha
    const validation = validateStrongPassword(newPassword);

    if (!validation.isValid) {
        return res.status(400).json({
            success: false,
            message: 'A senha não atende aos requisitos de segurança',
            errors: validation.errors
        });
    }

    next();
};

/**
 * Calculates the strength of a password on a scale of 0-100
 * Considers length and character type complexity
 * Useful for providing user feedback on password quality
 * @param {string} password - The password to evaluate
 * @returns {number} Strength score from 0 to 100
 * @example
 * // Scoring breakdown:
 * // Length: 8+ chars (20 pts), 12+ chars (+10 pts), 16+ chars (+10 pts)
 * // Complexity: lowercase (15 pts), uppercase (15 pts), digits (15 pts), special chars (15 pts)
 * 
 * calculatePasswordStrength('abc123') // Returns ~35 (weak)
 * calculatePasswordStrength('MyP@ssw0rd123') // Returns ~90 (strong)
 */
const calculatePasswordStrength = (password) => {
    let strength = 0;

    // Comprimento
    if (password.length >= 8) strength += 20;
    if (password.length >= 12) strength += 10;
    if (password.length >= 16) strength += 10;

    // Complexidade
    if (/[a-z]/.test(password)) strength += 15;
    if (/[A-Z]/.test(password)) strength += 15;
    if (/\d/.test(password)) strength += 15;
    if (/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) strength += 15;

    return Math.min(strength, 100);
};

module.exports = {
    validateStrongPassword,
    validatePasswordMiddleware,
    calculatePasswordStrength
};
