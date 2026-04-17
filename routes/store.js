require('dotenv').config();
const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
// ⚠️ MUDANÇA: Importando a Store através do index.js da pasta models
const { Store } = require('../models'); 
const authenticateMiddleware = require('../middleware/auth.js');
const { checkAdmin } = require('../middleware/checkAdmin.js');
const { registerLimiter } = require('../middleware/registerLimiter.js');
const Joi = require('joi');

const router = express.Router();
const adminKey = process.env.ADMIN_KEY;
const secretKey = adminKey;

const { v4: uuidv4 } = require('uuid');  // Para gerar UUIDs únicos
const moment = require('moment');        // Para manipular datas de expiração

// ==========================================
// REGISTRO DE NOVA LOJA (Por um Admin)
// ==========================================
router.post('/registerStore', checkAdmin, async (req, res) => {
  if (!adminKey) throw new Error('SECRET_KEY required');
  
  // Incluímos campos extras que podem ser úteis no cadastro inicial
  const { name, password, email, cnpj } = req.body;

  // Validação do corpo da requisição com Joi
  const schema = Joi.object({
    name: Joi.string().min(3).max(50).required(),
    password: Joi.string().min(8).required(),
    email: Joi.string().email().optional(),
    cnpj: Joi.string().optional()
  });
  
  const { error } = schema.validate(req.body);
  if (error) return res.status(400).json({ error: error.details[0].message });

  try {
    const existingStore = await Store.findOne({ where: { name } });
    if (existingStore) {
      return res.status(400).json({ error: 'Name already registered' });
    }

    const passwordHash = bcrypt.hashSync(password, 10);
    
    // Gerar chave de licença única e definir data de expiração (Licença SaaS)
    const licenseKey = uuidv4();
    const licenseExpiration = moment().add(1, 'year').toDate();  
    
    const store = await Store.create({
      name,
      password: passwordHash,
      email: email || null,
      cnpj: cnpj || null,
      licenseKey,
      licenseExpiration,
      licenseStatus: 'active', // Campo adicionado para controle de licença
      active: true // Refere-se ao status geral no banco
    });

    res.status(201).json({
      message: 'Store registered successfully',
      licenseKey: store.licenseKey,
      licenseExpiration: store.licenseExpiration,
    });
  } catch (err) {
    res.status(500).json({
      error: 'Error registering store',
      message: err.message || 'Unknown error',
      stack: process.env.NODE_ENV === 'development' ? err.stack : undefined,
    });
  }
});

// ==========================================
// ALTERAÇÃO DE SENHA DA LOJA
// ==========================================
router.post('/newpassword', async (req, res) => {
  const { name, password, newpassword } = req.body;

  const schema = Joi.object({
    name: Joi.string().required(),
    password: Joi.string().min(4).required(),
    newpassword: Joi.string().min(4).required(),
  });
  
  const { error } = schema.validate(req.body);
  if (error) return res.status(400).json({ error: error.details[0].message });

  try {
    const store = await Store.findOne({ where: { name } });
    if (!store) {
      return res.status(404).json({ error: 'Loja não encontrada' });
    }

    const isMatch = await bcrypt.compare(password, store.password);
    if (!isMatch) {
      return res.status(401).json({ error: 'Senha atual incorreta' });
    }

    const newHashedPassword = bcrypt.hashSync(newpassword, 10);
    await store.update({ password: newHashedPassword });

    res.status(200).json({ message: 'Senha alterada com sucesso' });
  } catch (err) {
    res.status(500).json({
      error: 'Erro ao alterar senha',
      message: err.message || 'Erro desconhecido',
      stack: process.env.NODE_ENV === 'development' ? err.stack : undefined,
    });
  }
});

// ==========================================
// LOGIN DA LOJA NO PDV/DASHBOARD
// ==========================================
router.post('/login', registerLimiter, async (req, res) => {
  const { name, password } = req.body;

  try {
    const store = await Store.findOne({ where: { name } });
    
    if (!store || !bcrypt.compareSync(password, store.password)) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Verificar licença e se a loja está ativa
    const currentDate = moment();
    if (!store.active || store.licenseStatus !== 'active' || moment(store.licenseExpiration).isBefore(currentDate)) {
      return res.status(403).json({ error: 'Store inactive, license expired or suspended' });
    }

    // ⚠️ ATENÇÃO: O token agora carrega o ID da Store, e não do Restaurant
    const token = jwt.sign({ id: store.id }, secretKey, { expiresIn: '12h' }); // Aumentado para cobrir um turno do PDV

    res.json({
      token,
      store: { 
        id: store.id, 
        name: store.name,
        segment: store.segment,
        email: store.email
      },
      licenseKey: store.licenseKey,
      licenseExpiration: store.licenseExpiration,
    });
  } catch (err) {
    res.status(500).json({
      error: 'Error logging in',
      message: err.message || 'Unknown error',
      stack: process.env.NODE_ENV === 'development' ? err.stack : undefined,
    });
  }
});

// ==========================================
// ROTAS DO PAINEL MASTER (SUPER ADMIN)
// ==========================================

router.get('/admin', checkAdmin, async (req, res) => {
    if (!adminKey) {
        return res.status(401).json({ error: 'Key undefined' });
    } else {
        return res.status(200).json({ message: 'Admin authenticated' });
    }
});

// Buscar os dados da própria loja logada (Aba Configurações no Flutter)
router.get('/store', authenticateMiddleware, async (req, res) => {
    try {
        const store = await Store.findByPk(req.store.id, {
            attributes: ['id', 'name', 'cnpj', 'phone', 'email', 'address', 'segment']
        });
        if (!store) {
            return res.status(404).json({ error: 'Store not found' });
        }
        res.json(store);
    } catch (err) {
        res.status(500).json({ 
            error: 'Error fetching store',
            message: err.message || 'Unknown error',
            stack: process.env.NODE_ENV === 'development' ? err.stack : undefined
         });
    }
});

// Admin Master lista TODAS as Lojas
router.get('/admin/stores', checkAdmin, async (req, res) => {
    try {
        const stores = await Store.findAll({
            attributes: ['id', 'name', 'cnpj', 'licenseStatus', 'licenseExpiration', 'active']
        });
        res.json(stores);
    } catch (err) {
        res.status(500).json({ error: 'Error listing stores', err });
    }
});

// Atualizar informações de uma loja (O próprio admin master faz isso ou a própria loja, dependendo de como você configurar)
router.put('/updateStore/:id', checkAdmin, async (req, res) => {
    const { id } = req.params;
    const { name, cnpj, phone, email, address, segment } = req.body;

    if (!name || typeof name !== 'string' || name.trim() === '') {
        return res.status(400).json({ error: 'A valid store name is required' });
    }

    try {
        const store = await Store.findByPk(id);
        
        if (!store) {
            return res.status(404).json({ error: 'Store not found' });
        }

        // Atualiza campos
        store.name = name.trim();
        if(cnpj !== undefined) store.cnpj = cnpj;
        if(phone !== undefined) store.phone = phone;
        if(email !== undefined) store.email = email;
        if(address !== undefined) store.address = address;
        if(segment !== undefined) store.segment = segment;

        await store.save();

        res.json({
            message: 'Store updated successfully',
            store: { id: store.id, name: store.name }
        });
    } catch (err) {
        console.error('Error updating store:', err);
        res.status(500).json({ 
            error: 'Failed updating store', 
            message: err.message || 'Unknown error',
            stack: process.env.NODE_ENV === 'development' ? err.stack : undefined 
        });
    }
});

// Admin Master deleta uma loja
router.delete('/admin/stores/:id', checkAdmin, async (req, res) => {
    const { id } = req.params;

    try {
        if (!id || isNaN(id)) {
            return res.status(400).json({ error: 'Invalid store ID' });
        }

        const store = await Store.findByPk(id);

        if (!store) {
            return res.status(404).json({ error: 'Store not found' });
        }

        // ⚠️ CUIDADO: Destruir uma loja pode causar erros se houver Produtos e Vendas linkados a ela.
        // O ideal no Sequelize é configurar "ON DELETE CASCADE" nas associações, 
        // ou mudar o store.active para "false" em vez de apagar do banco.
        await store.destroy();

        res.json({ message: 'Store successfully deleted' });
    } catch (err) {
        console.error('Falha ao excluir loja:', err.message, err.stack);
        res.status(500).json({
            error: 'Failed to delete store',
            message: err.message || 'Unknown error',
            stack: process.env.NODE_ENV === 'development' ? err.stack : undefined
        });
    }
});

module.exports = router;