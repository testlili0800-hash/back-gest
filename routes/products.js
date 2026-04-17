const express = require('express');
// Importamos do 'models' (que vai ler o index.js automaticamente e trazer o Product com a conexão certa)
const { Product } = require('../models'); 
const authenticateMiddleware = require('../middleware/auth.js');

const router = express.Router();

// Register a new product
router.post('/registerProducts', authenticateMiddleware, async (req, res) => {
    // Atualizado para receber os novos campos do PDV
    const { 
        name, price, cost_price, quantity, 
        min_stock, expiration_date, status, barcode, categoryId 
    } = req.body;

    if (!name || price === undefined) {
        return res.status(400).json({ error: 'Missing required fields: name, price' });
    }

    try {
        const product = await Product.create({
            name: name.trim(),
            price: parseFloat(price),
            cost_price: cost_price ? parseFloat(cost_price) : 0.00,
            quantity: parseInt(quantity) || 0,
            min_stock: parseInt(min_stock) || 5,
            expiration_date: expiration_date || null,
            status: status ? status.trim() : 'Ativo',
            barcode: barcode ? barcode.trim() : null,
            categoryId: categoryId || null,
            created_at: new Date(),
            // ⚠️ ATENÇÃO: O seu middleware de auth precisará ser atualizado 
            // para colocar req.store no lugar de req.restaurant
            storeId: req.store.id 
        });

        res.status(201).json({ message: 'Produto registrado com sucesso!', product });
    } catch (err) {
        console.error(err);
        res.status(500).json({ 
            error: 'Erro ao registrar produto',
            message: err.message || 'Unknown error',
            stack: process.env.NODE_ENV === 'development' ? err.stack : undefined
        });
    }
});

// List all products for the authenticated store
router.get('/products', authenticateMiddleware, async (req, res) => {
    try {
        const products = await Product.findAll({
            where: { storeId: req.store.id }, // Atualizado para storeId
            attributes: [
                'id', 'name', 'price', 'cost_price', 'quantity', 
                'min_stock', 'expiration_date', 'status', 'barcode', 'categoryId', 'created_at'
            ]
        });
        res.json(products);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Erro ao listar produtos' });
    }
});

// Update a product
router.put('/products/:id', authenticateMiddleware, async (req, res) => {
    const { id } = req.params;
    const { 
        name, price, cost_price, quantity, 
        min_stock, expiration_date, status, barcode, categoryId 
    } = req.body;

    try {
        const product = await Product.findOne({
            where: {
                id,
                storeId: req.store.id // Atualizado para storeId
            }
        });

        if (!product) {
            return res.status(404).json({ error: 'Produto não encontrado' });
        }

        // Atualizando os campos
        if (name) product.name = name.trim();
        if (price !== undefined) product.price = parseFloat(price);
        if (cost_price !== undefined) product.cost_price = parseFloat(cost_price);
        if (quantity !== undefined) product.quantity = parseInt(quantity);
        if (min_stock !== undefined) product.min_stock = parseInt(min_stock);
        if (expiration_date !== undefined) product.expiration_date = expiration_date;
        if (status) product.status = status.trim();
        if (barcode !== undefined) product.barcode = barcode ? barcode.trim() : null;
        if (categoryId !== undefined) product.categoryId = categoryId;

        await product.save();

        res.json({ message: 'Produto atualizado com sucesso', product });
    } catch (err) {
        console.error(err);
        res.status(500).json({ 
            error: 'Erro ao atualizar produto',
            message: err.message || 'Unknown error',
            stack: process.env.NODE_ENV === 'development' ? err.stack : undefined
         });
    }
});

// Delete a product
router.delete('/products/:id', authenticateMiddleware, async (req, res) => {
    const { id } = req.params;

    try {
        const product = await Product.findOne({
            where: {
                id,
                storeId: req.store.id // Atualizado para storeId
            }
        });

        if (!product) {
            return res.status(404).json({ error: 'Produto não encontrado' });
        }

        await product.destroy();

        res.json({ message: 'Produto excluído com sucesso' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ 
            error: 'Erro ao deletar produto',
            message: err.message || 'Unknown error',
            stack: process.env.NODE_ENV === 'development' ? err.stack : undefined
        });
    }
});

module.exports = router;