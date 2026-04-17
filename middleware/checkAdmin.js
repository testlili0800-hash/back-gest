require('dotenv').config();

const adminKey = process.env.ADMIN_KEY;

module.exports.checkAdmin = (req, res, next) => {
    const providedKey = req.headers['x-admin-key']; // Header customizado
    if (!providedKey || providedKey !== adminKey) {
        return res.status(403).json({ error: 'Unauthorized access.' });
    }
    next();
};