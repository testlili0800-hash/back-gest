const express = require('express');
const { Sale, Product, Transaction, sequelize } = require('../models');
const authenticateMiddleware = require('../middleware/auth.js');

const router = express.Router();

// ==========================================
// FINALIZAR COMPRA (PDV)
// ==========================================
router.post('/checkout', authenticateMiddleware, async (req, res) => {
    // O Flutter vai enviar os itens do carrinho e o método de pagamento
    const { items, payment_method } = req.body;

    if (!items || items.length === 0 || !payment_method) {
        return res.status(400).json({ error: 'Carrinho vazio ou método de pagamento não informado.' });
    }

    // Usamos uma "Transação do Banco de Dados" (Para garantir que se der erro em algo, ele cancela tudo)
    const t = await sequelize.transaction();

    try {
        let totalAmount = 0;

        // 1. Calcula o total e verifica/atualiza o estoque
        for (const item of items) {
            const product = await Product.findOne({
                where: { id: item.id, storeId: req.store.id },
                transaction: t
            });

            if (!product) {
                throw new Error(`Produto não encontrado: ${item.name}`);
            }
            if (product.quantity < item.qtd) {
                throw new Error(`Estoque insuficiente para o produto: ${product.name}`);
            }

            // Soma o total da venda
            totalAmount += parseFloat(product.price) * parseInt(item.qtd);

            // Desconta do estoque
            await product.decrement('quantity', { by: item.qtd, transaction: t });
        }

        // 2. Registra a Venda
        const sale = await Sale.create({
            total_amount: totalAmount,
            payment_method: payment_method,
            status: 'Concluída',
            storeId: req.store.id
        }, { transaction: t });

        // 3. Lança o valor automaticamente no Financeiro (Receita)
       const finance =  await Transaction.create({
            description: `Venda PDV #${sale.id}`,
            type: 'Receita',
            amount: totalAmount,
            date: new Date(),
            payment_method: payment_method,
            storeId: req.store.id
        }, { transaction: t });

       if (sale && finance){
         // Se tudo deu certo, confirma as mudanças no banco
        await t.commit();
          res.status(201).json({ message: 'Venda finalizada com sucesso!', saleId: sale.id, total: totalAmount });
       }
       else{
        console.log("falha ")
       }

      
    } catch (err) {
        // Se deu qualquer erro (ex: falta de estoque), desfaz tudo!
        await t.rollback();
        console.error(err);
        res.status(400).json({ error: err.message || 'Erro ao processar a venda' });
    }
});

// ==========================================
// LISTAR HISTÓRICO DE VENDAS
// ==========================================
router.get('/sales', authenticateMiddleware, async (req, res) => {
    try {
        const sales = await Sale.findAll({
            where: { storeId: req.store.id },
            order: [['created_at', 'DESC']]
        });
        res.json(sales);
    } catch (err) {
        res.status(500).json({ error: 'Erro ao buscar histórico de vendas' });
    }
});

module.exports = router;