const express = require('express');
// Importamos do 'models' (que vai ler o index.js automaticamente e trazer o Product com a conexão certa)
const { Product } = require('../models'); 
const authenticateMiddleware = require('../middleware/auth.js');
const { Op } = require('sequelize');

const router = express.Router();

// Register a new product
router.post('/registerProducts', authenticateMiddleware, async (req, res) => {
    const { 
        name, price, cost_price, quantity, 
        min_stock, expiration_date, status, barcode, categoryId 
    } = req.body;

    if (!name || price === undefined) {
        return res.status(400).json({ error: 'Missing required fields: name, price' });
    }

    try {
        const cleanName = name.trim();
        const cleanBarcode = barcode ? barcode.trim() : null;

        // 2. 🔍 CRIANDO A LISTA DE VERIFICAÇÃO (OU)
        // Sempre vamos verificar se o nome já existe
        const orConditions = [{ name: cleanName }];
        
        // Se a pessoa digitou um código de barras, adicionamos ele na lista de verificação
        if (cleanBarcode) {
            orConditions.push({ barcode: cleanBarcode });
        }

        // 3. FAZENDO A BUSCA NO BANCO
        const existingProduct = await Product.findOne({
            where: {
                storeId: req.store.id, // Amarrado à loja!
                [Op.or]: orConditions  // Busca pelo Nome OU pelo Código de barras
            }
        });

        if (existingProduct) {
            // Se o banco achou alguma coisa, vamos descobrir quem foi o culpado (Nome ou Código?)
            if (existingProduct.name.toLowerCase() === cleanName.toLowerCase()) {
                return res.status(400).json({
                    error: 'Nome já cadastrado',
                    message: `O produto '${cleanName}' já está cadastrado no seu estoque.`
                });
            }
            if (existingProduct.barcode === cleanBarcode) {
                return res.status(400).json({
                    error: 'Código de barras duplicado',
                    message: `O código de barras ${cleanBarcode} já pertence ao produto: ${existingProduct.name}`
                });
            }
        }

        // 4. Se passou pelas duas verificações, cria o produto!
        const product = await Product.create({
            name: cleanName,
            price: parseFloat(price),
            cost_price: cost_price ? parseFloat(cost_price) : 0.00,
            quantity: parseInt(quantity) || 0,
            min_stock: parseInt(min_stock) || 5,
            expiration_date: expiration_date || null,
            status: status ? status.trim() : 'Ativo',
            barcode: cleanBarcode, 
            categoryId: categoryId || null,
            created_at: new Date(),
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
// List all products for the authenticated store (COM FILTRO DE BUSCA)
router.get('/products', authenticateMiddleware, async (req, res) => {
    try {
        // 1. Captura o que o usuário digitou na barra de pesquisa (ex: ?search=arroz)
        const { search } = req.query;

        // 2. Condição base: O produto SEMPRE tem que pertencer à loja logada
        let whereCondition = { storeId: req.store.id };

        // 3. O "Algoritmo" de Busca: Se o usuário enviou um texto, montamos o filtro
        if (search) {
            whereCondition = {
                ...whereCondition, // Mantém a regra da loja
                [Op.or]: [
                    // O % significa "qualquer coisa antes ou depois". 
                    // Ex: se digitar "roz", ele acha "Arroz Branco".
                    { name: { [Op.like]: `%${search}%` } },
                    
                    // Permite que o operador "bipe" o código de barras no campo de busca também!
                    { barcode: { [Op.like]: `%${search}%` } }
                ]
            };
        }

        const products = await Product.findAll({
            where: whereCondition,
            attributes: [
                'id', 'name', 'price', 'cost_price', 'quantity', 
                'min_stock', 'expiration_date', 'status', 'barcode', 'categoryId', 'created_at'
            ],
            // Organiza em ordem alfabética para a tela do PDV ficar mais limpa
            order: [['name', 'ASC']] 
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
        // 1. Verifica se o produto que queremos editar realmente existe
        const product = await Product.findOne({
            where: {
                id,
                storeId: req.store.id
            }
        });

        if (!product) {
            return res.status(404).json({ error: 'Produto não encontrado' });
        }

        // 2. 🔍 VERIFICAÇÃO DE CÓDIGO DE BARRAS (A "Pegadinha" do Update)
        // Só fazemos a checagem se a pessoa mandou a variável barcode na requisição
        if (barcode !== undefined) {
            const cleanBarcode = barcode ? barcode.trim() : null;

            if (cleanBarcode) {
                const existingProduct = await Product.findOne({
                    where: {
                        barcode: cleanBarcode,
                        storeId: req.store.id,
                        id: { [Op.ne]: id } // ⚠️ A MÁGICA: "Id Not Equal (Não Igual) ao Id atual"
                    }
                });

                if (existingProduct) {
                    return res.status(400).json({
                        error: 'Código de barras já cadastrado',
                        message: `O código de barras ${cleanBarcode} já está em uso pelo produto: ${existingProduct.name}`
                    });
                }
            }
            // Se passou na validação, já atualizamos o campo no objeto
            product.barcode = cleanBarcode;
        }

        // 3. Atualizando os outros campos
        if (name) product.name = name.trim();
        if (price !== undefined) product.price = parseFloat(price);
        if (cost_price !== undefined) product.cost_price = parseFloat(cost_price);
        if (quantity !== undefined) product.quantity = parseInt(quantity);
        if (min_stock !== undefined) product.min_stock = parseInt(min_stock);
        if (expiration_date !== undefined) product.expiration_date = expiration_date;
        if (status) product.status = status.trim();
        if (categoryId !== undefined) product.categoryId = categoryId;

        // 4. Salva no banco de dados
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

        product.status = 'inativo';
        await product.save();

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