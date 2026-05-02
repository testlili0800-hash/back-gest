const express = require('express');
const { Category } = require('../models');
const authenticateMiddleware = require('../middleware/auth.js');

const router = express.Router();

// ==========================================
// 1. CRIAR CATEGORIA
// ==========================================
router.post('/categories', authenticateMiddleware, async (req, res) => {
    const { name, description } = req.body;

    if (!name || name.trim() === '') {
        return res.status(400).json({ error: 'O nome da categoria é obrigatório.' });
    }

    try {
        const cleanName = name.trim();

        // Verifica se a loja já tem uma categoria com esse exato nome
        const existingCategory = await Category.findOne({
            where: {
                name: cleanName,
                storeId: req.store.id
            }
        });

        if (existingCategory) {
            return res.status(400).json({ error: 'Já existe uma categoria com este nome.' });
        }

        const category = await Category.create({
            name: cleanName,
            description: description ? description.trim() : null,
            storeId: req.store.id
        });

        res.status(201).json({ message: 'Categoria criada com sucesso!', category });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Erro ao criar categoria.' });
    }
});

// ==========================================
// 2. LISTAR TODAS AS CATEGORIAS
// ==========================================
router.get('/categories', authenticateMiddleware, async (req, res) => {
    try {
        const categories = await Category.findAll({
            where: { storeId: req.store.id },
            order: [['name', 'ASC']] // Traz em ordem alfabética para facilitar no front-end
        });

        res.json(categories);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Erro ao listar categorias.' });
    }
});

// ==========================================
// 3. EDITAR CATEGORIA
// ==========================================
router.put('/categories/:id', authenticateMiddleware, async (req, res) => {
    const { id } = req.params;
    const { name, description, status } = req.body;

    try {
        const category = await Category.findOne({
            where: { id, storeId: req.store.id }
        });

        if (!category) {
            return res.status(404).json({ error: 'Categoria não encontrada.' });
        }

        // Atualiza apenas o que foi enviado
        if (name) category.name = name.trim();
        if (description !== undefined) category.description = description.trim();
        if (status) category.status = status.trim();

        await category.save();

        res.json({ message: 'Categoria atualizada com sucesso!', category });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Erro ao atualizar categoria.' });
    }
});

// ==========================================
// 4. EXCLUIR CATEGORIA (Deleção Lógica - Paranoid)
// ==========================================
router.delete('/categories/:id', authenticateMiddleware, async (req, res) => {
    const { id } = req.params;

    try {
        const category = await Category.findOne({
            where: { id, storeId: req.store.id }
        });

        if (!category) {
            return res.status(404).json({ error: 'Categoria não encontrada.' });
        }

        // 🛡️ O Sequelize intercepta e preenche o 'deletedAt' (preservando o histórico)
        await category.destroy();

        res.json({ message: 'Categoria excluída com sucesso.' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Erro ao excluir categoria.' });
    }
});

module.exports = router;