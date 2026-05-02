const express = require('express');
const { Promotion, Product } = require('../models');
const authenticateMiddleware = require('../middleware/auth.js');
const { Op } = require('sequelize');

const router = express.Router();

// ==========================================
// 1. CRIAR PROMOÇÃO E VINCULAR PRODUTOS
// ==========================================
router.post('/promotions', authenticateMiddleware, async (req, res) => {
    const { 
        name, discount_type, discount_value, 
        start_date, end_date, productIds 
    } = req.body;

    if (!name || !discount_type || discount_value === undefined) {
        return res.status(400).json({ error: 'Campos obrigatórios faltando: name, discount_type, discount_value' });
    }

    try {
        // 1. Cria a promoção base
        const promotion = await Promotion.create({
            name: name.trim(),
            discount_type,
            discount_value: parseFloat(discount_value),
            start_date: start_date || new Date(),
            end_date: end_date || null,
            storeId: req.store.id
        });

        // 2. 🪄 A MÁGICA: Vincula os produtos à promoção
        if (productIds && Array.isArray(productIds) && productIds.length > 0) {
            // Verifica se os produtos enviados realmente existem e pertencem a essa loja
            const products = await Product.findAll({
                where: {
                    id: { [Op.in]: productIds },
                    storeId: req.store.id
                }
            });

            // O Sequelize criou esse método 'setProducts' porque usamos "as: 'products'" na associação!
            await promotion.setProducts(products); 
        }

        // Busca a promoção recém-criada já com os produtos pendurados para retornar no JSON
        const createdPromotion = await Promotion.findByPk(promotion.id, {
            include: [{
                model: Product,
                as: 'products',
                attributes: ['id', 'name', 'price'] // Traz só o essencial do produto
            }]
        });

        res.status(201).json({ message: 'Promoção criada com sucesso!', promotion: createdPromotion });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Erro ao criar promoção.' });
    }
});

// ==========================================
// 2. LISTAR TODAS AS PROMOÇÕES ATIVAS
// ==========================================
router.get('/promotions', authenticateMiddleware, async (req, res) => {
    try {
        const promotions = await Promotion.findAll({
            where: { storeId: req.store.id },
            include: [{
                model: Product,
                as: 'products',
                attributes: ['id', 'name', 'price']
            }],
            order: [['created_at', 'DESC']]
        });

        res.json(promotions);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Erro ao listar promoções.' });
    }
});

// ==========================================
// 3. EXCLUIR PROMOÇÃO (Deleção Lógica - Paranoid)
// ==========================================
router.delete('/promotions/:id', authenticateMiddleware, async (req, res) => {
    const { id } = req.params;

    try {
        const promotion = await Promotion.findOne({
            where: { id, storeId: req.store.id }
        });

        if (!promotion) {
            return res.status(404).json({ error: 'Promoção não encontrada.' });
        }

        // 🛡️ O Sequelize intercepta isso! 
        // Como 'paranoid: true' está ativo no modelo, ele não apaga do banco, 
        // apenas preenche a coluna 'deletedAt' com a data de hoje.
        await promotion.destroy(); 

        res.json({ message: 'Promoção encerrada e removida com sucesso (histórico mantido).' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Erro ao excluir promoção.' });
    }
});

module.exports = router;