const express = require('express');
const { Op } = require('sequelize');
const { CashShift, Transaction } = require('../models');
const authenticateMiddleware = require('../middleware/auth.js');

const router = express.Router();

// ==========================================
// 1. ABRIR CAIXA (Iniciar Turno)
// ==========================================
router.post('/cash-shifts/open', authenticateMiddleware, async (req, res) => {
    const { opening_balance } = req.body;

    try {
        // 🔍 Verifica se já existe um caixa aberto para esta loja
        const openShift = await CashShift.findOne({
            where: {
                storeId: req.store.id,
                status: 'Aberto'
            }
        });

        if (openShift) {
            return res.status(400).json({ 
                error: 'Já existe um caixa aberto.',
                message: 'Feche o caixa atual antes de abrir um novo turno.'
            });
        }

        // Abre o novo caixa
        const newShift = await CashShift.create({
            opening_balance: parseFloat(opening_balance) || 0.00,
            opening_time: new Date(),
            status: 'Aberto',
            storeId: req.store.id
            // employeeId: req.employee.id // (Se tiver o ID do funcionário logado no token, adicione aqui!)
        });

        res.status(201).json({ message: 'Caixa aberto com sucesso!', shift: newShift });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Erro ao abrir o caixa.' });
    }
});

// ==========================================
// 2. VER STATUS DO CAIXA ATUAL
// ==========================================
router.get('/cash-shifts/current', authenticateMiddleware, async (req, res) => {
    try {
        const currentShift = await CashShift.findOne({
            where: { storeId: req.store.id, status: 'Aberto' }
        });

        if (!currentShift) {
            return res.status(404).json({ message: 'Nenhum caixa aberto no momento.' });
        }

        res.json(currentShift);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Erro ao buscar o status do caixa.' });
    }
});

// ==========================================
// 3. FECHAR CAIXA (Conferência e Quebra)
// ==========================================
router.post('/cash-shifts/close', authenticateMiddleware, async (req, res) => {
    const { closing_balance_actual, notes } = req.body;

    if (closing_balance_actual === undefined) {
        return res.status(400).json({ error: 'É necessário informar o valor físico contado na gaveta.' });
    }

    try {
        // 1. Acha o caixa que está aberto
        const shift = await CashShift.findOne({
            where: { storeId: req.store.id, status: 'Aberto' }
        });

        if (!shift) {
            return res.status(400).json({ error: 'Não há nenhum caixa aberto para fechar.' });
        }

        const endTime = new Date();

        // 2. 🧮 O CÁLCULO MÁGICO (Soma tudo o que aconteceu durante o turno)
        // Busca todas as transações (Receitas e Despesas) criadas DESDE a hora que o caixa abriu
        const transactions = await Transaction.findAll({
            where: {
                storeId: req.store.id,
                date: { [Op.gte]: shift.opening_time } // gte = Greater Than or Equal (Maior ou igual à hora de abertura)
            }
        });

        let totalReceitas = 0;
        let totalDespesas = 0;

        transactions.forEach(t => {
            if (t.type === 'Receita') totalReceitas += parseFloat(t.amount);
            if (t.type === 'Despesa') totalDespesas += parseFloat(t.amount);
        });

        // Valor Esperado = Troco Inicial + Entradas - Saídas
        const expectedBalance = parseFloat(shift.opening_balance) + totalReceitas - totalDespesas;
        const actualBalance = parseFloat(closing_balance_actual);
        const difference = actualBalance - expectedBalance; // Se for negativo, houve quebra (sumiu dinheiro)

        // 3. Atualiza e fecha o turno
        shift.closing_balance_expected = expectedBalance;
        shift.closing_balance_actual = actualBalance;
        shift.closing_time = endTime;
        shift.status = 'Fechado';
        
        // Se houver anotação, junta com a informação de sobra/quebra
        let finalNotes = difference < 0 ? `QUEBRA DE CAIXA: Faltou R$ ${Math.abs(difference).toFixed(2)}. ` : '';
        finalNotes += difference > 0 ? `SOBRA DE CAIXA: Sobrou R$ ${difference.toFixed(2)}. ` : '';
        finalNotes += notes || '';
        
        shift.notes = finalNotes.trim();

        await shift.save();

        res.json({
            message: 'Caixa fechado com sucesso!',
            resumo: {
                abertura: shift.opening_balance,
                total_receitas: totalReceitas,
                total_despesas: totalDespesas,
                esperado_sistema: expectedBalance.toFixed(2),
                contado_gaveta: actualBalance.toFixed(2),
                diferenca: difference.toFixed(2),
                resultado: difference < 0 ? 'Quebra (Falta)' : difference > 0 ? 'Sobra' : 'Bateu exato'
            },
            shift
        });

    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Erro ao fechar o caixa.' });
    }
});

// ==========================================
// 4. HISTÓRICO DE CAIXAS (Para o Gerente)
// ==========================================
router.get('/cash-shifts', authenticateMiddleware, async (req, res) => {
    try {
        const shifts = await CashShift.findAll({
            where: { storeId: req.store.id },
            order: [['opening_time', 'DESC']]
        });
        res.json(shifts);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Erro ao listar os turnos de caixa.' });
    }
});

module.exports = router;