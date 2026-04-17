const rateLimit = require('express-rate-limit');

module.exports.registerLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutos
    max: 5, // Máximo 5 requisições por IP nesse tempo
    message: { error: 'Muitas tentativas de cadastro. Tente novamente mais tarde.' }
});