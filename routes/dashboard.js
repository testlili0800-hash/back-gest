const express = require('express');
const { Sale, Transaction, Product, sequelize } = require('../models');
const { Op } = require('sequelize');
const authenticateMiddleware = require('../middleware/auth.js');
const moment = require('moment'); // Importante para cálculos de datas

const router = express.Router();

// ==========================================
// KPIs DO DASHBOARD (Faturamento, Vendas, Ticket)
// ==========================================
router.get('/kpis', authenticateMiddleware, async (req, res) => {
    try {
        const today = moment().startOf('day');

        // Busca todas as vendas do dia da loja logada
        const salesToday = await Sale.findAll({
            where: {
                storeId: req.store.id,
                created_at: { [Op.gte]: today.toDate() }
            }
        });

        const totalVendas = salesToday.length;
        const faturamento = salesToday.reduce((sum, sale) => sum + parseFloat(sale.total_amount), 0);
        const ticketMedio = totalVendas > 0 ? (faturamento / totalVendas) : 0;

        // Simulando a comparação com ontem (pode implementar depois)
        res.json({
            faturamento: faturamento,
            faturamentoTendencia: 'Atualizado agora',
            vendasRealizadas: totalVendas,
            vendasTendencia: 'Hoje',
            ticketMedio: ticketMedio,
            ticketMedioTendencia: 'Média de hoje',
            ticketNegativo: false,
            lucroBruto: faturamento * 0.40, // Simulação de 40% de margem
            lucroBrutoTendencia: 'Margem estimada'
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Erro ao carregar KPIs' });
    }
});

// ==========================================
// ÚLTIMAS VENDAS (Tabela do Dashboard)
// ==========================================
router.get('/recent-sales', authenticateMiddleware, async (req, res) => {
    try {
        const sales = await Sale.findAll({
            where: { storeId: req.store.id },
            order: [['created_at', 'DESC']],
            limit: 5 // Traz apenas as últimas 5 vendas
        });

        // Formata para o Flutter ler fácil
        const formattedSales = sales.map(sale => ({
            id: `Pedido #${sale.id}`,
            hora: moment(sale.created_at).format('HH:mm'),
            metodo: sale.payment_method,
            valor: parseFloat(sale.total_amount)
        }));

        res.json(formattedSales);
    } catch (err) {
        res.status(500).json({ error: 'Erro ao carregar vendas recentes' });
    }
});

// ==========================================
// ALERTAS DO SISTEMA (Estoque e Validade)
// ==========================================
router.get('/alerts', authenticateMiddleware, async (req, res) => {
    try {
        // Busca produtos onde a quantidade atual é MENOR ou IGUAL ao estoque mínimo
        const lowStockProducts = await Product.findAll({
            where: {
                storeId: req.store.id,
                quantity: { [Op.lte]: sequelize.col('min_stock') },
                status: 'Ativo'
            }
        });

        const alerts = lowStockProducts.map(p => ({
            tipo: 'Estoque Baixo',
            mensagem: `${p.name} restam apenas ${p.quantity} un.`,
            icone: 'estoque'
        }));

        res.json(alerts);
    } catch (err) {
        res.status(500).json({ error: 'Erro ao carregar alertas' });
    }
});

module.exports = router;