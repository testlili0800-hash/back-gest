require('dotenv').config
const jwt = require('jsonwebtoken');
const Store = require('../models/stores.js');

const secretKey =  process.env.ADMIN_KEY;

const authenticateMiddleware = async (req, res, next) => {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) return res.status(401).json({ error: 'Token not provided' });

    try {
        const decoded = jwt.verify(token, secretKey);
        const store = await Store.findByPk(decoded.id);
        if (!store) return res.status(401).json({ error: 'Store not found' });
        req.store = store;
        next();
    } catch (err) {
        res.status(401).json({ error: 'Invalid token',
            message: err.message || 'Unknown error',
            stack: process.env.NODE_ENV === 'development' ? err.stack : undefined
         });
    }
};

module.exports = authenticateMiddleware;