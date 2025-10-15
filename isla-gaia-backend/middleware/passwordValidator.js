// Validador de senha forte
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

// Middleware para validação de senha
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

// Função para calcular força da senha (0-100)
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
