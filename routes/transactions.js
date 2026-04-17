const express = require('express');
const { Transaction } = require('../models');
const authenticateMiddleware = require('../middleware/auth.js');

const router = express.Router();

// ==========================================
// CRIAR TRANSAÇÃO MANUAL (Despesas, Aportes)
// ==========================================
router.post('/registerTransaction', authenticateMiddleware, async (req, res) => {
    const { description, type, amount, date, payment_method } = req.body;

    if (!description || !type || !amount) {
        return res.status(400).json({ error: 'Campos descrição, tipo e valor são obrigatórios.' });
    }

    try {
        const transaction = await Transaction.create({
            description: description.trim(),
            type: type, // 'Receita' ou 'Despesa'
            amount: parseFloat(amount),
            date: date ? new Date(date) : new Date(),
            payment_method: payment_method || null,
            storeId: req.store.id
        });

        res.status(201).json({ message: 'Transação registrada com sucesso!', transaction });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Erro ao registrar transação financeira' });
    }
});

// ==========================================
// LISTAR TODAS AS TRANSAÇÕES (Para a tela Financeiro)
// ==========================================
router.get('/transactions', authenticateMiddleware, async (req, res) => {
    try {
        const transactions = await Transaction.findAll({
            where: { storeId: req.store.id },
            order: [['date', 'DESC'], ['id', 'DESC']]
        });
        res.json(transactions);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Erro ao listar transações' });
    }
});

// ==========================================
// DELETAR/CANCELAR TRANSAÇÃO
// ==========================================
router.delete('/transactions/:id', authenticateMiddleware, async (req, res) => {
    try {
        const transaction = await Transaction.findOne({
            where: { id: req.params.id, storeId: req.store.id }
        });

        if (!transaction) return res.status(404).json({ error: 'Transação não encontrada' });

        await transaction.destroy();
        res.json({ message: 'Transação excluída com sucesso' });
    } catch (err) {
        res.status(500).json({ error: 'Erro ao excluir transação' });
    }
});

module.exports = router;