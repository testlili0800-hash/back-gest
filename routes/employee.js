const express = require('express');
const { Op } = require('sequelize'); // ⚠️ Importação vital para o Update
const { Employee } = require('../models'); 
const authenticateMiddleware = require('../middleware/auth.js');

const router = express.Router();

// ==========================================
// REGISTRAR UM NOVO COLABORADOR
// ==========================================
router.post('/registerEmployee', authenticateMiddleware, async (req, res) => {
    const { name, cpf, phone, role, access_level, status } = req.body;

    if (!name || !role || !access_level) {
        return res.status(400).json({ error: 'Campos obrigatórios ausentes: name, role, access_level' });
    }

    try {
        const cleanCpf = cpf ? cpf.trim() : null;

        // 🔍 VERIFICAÇÃO AMIGÁVEL DE CPF DUPLICADO
        if (cleanCpf) {
            const existingEmployee = await Employee.findOne({
                where: { 
                    cpf: cleanCpf,
                    storeId: req.store.id // Garante que a busca é na loja atual
                }
            });

            if (existingEmployee) {
                return res.status(400).json({ 
                    error: 'CPF já cadastrado',
                    message: `O CPF ${cleanCpf} já está cadastrado para o colaborador: ${existingEmployee.name}`
                });
            }
        }

        // Se passou pela verificação, cria o colaborador
        const employee = await Employee.create({
            name: name.trim(),
            cpf: cleanCpf,
            phone: phone ? phone.trim() : null,
            role: role.trim(),
            access_level: access_level.trim(),
            status: status ? status.trim() : 'Ativo',
            storeId: req.store.id 
        });
        
        res.status(201).json({ message: 'Colaborador registrado com sucesso', employee });
    } catch (err) {
        console.error(err);
        // Fallback: Caso algo passe despercebido e o banco trave
        if (err.name === 'SequelizeUniqueConstraintError') {
            return res.status(400).json({ error: 'Este CPF já está cadastrado no sistema.' });
        }
        res.status(500).json({ error: 'Erro ao registrar colaborador' });
    }
});

// ==========================================
// LISTAR TODOS OS COLABORADORES DA LOJA
// ==========================================
router.get('/employees', authenticateMiddleware, async (req, res) => {
    try {
        const employees = await Employee.findAll({
            where: { storeId: req.store.id },
            attributes: ['id', 'name', 'cpf', 'phone', 'role', 'access_level', 'status', 'storeId']
        });
        res.json(employees);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Erro ao listar colaboradores' });
    }
});

// ==========================================
// ATUALIZAR UM COLABORADOR
// ==========================================
router.put('/employees/:id', authenticateMiddleware, async (req, res) => {
    const { id } = req.params;
    const { name, cpf, phone, role, access_level, status } = req.body;

    try {
        const employee = await Employee.findOne({
            where: {
                id,
                storeId: req.store.id 
            }
        });

        if (!employee) {
            return res.status(404).json({ error: 'Colaborador não encontrado' });
        }

        const cleanCpf = cpf ? cpf.trim() : null;

        // 🔍 A PEGADINHA DO UPDATE: Ignorar o próprio ID na busca
        if (cleanCpf) {
            const existingEmployee = await Employee.findOne({
                where: {
                    cpf: cleanCpf,
                    storeId: req.store.id,
                    id: { [Op.ne]: id } // ⚠️ MÁGICA: Não barrar se o CPF for da própria pessoa!
                }
            });

            if (existingEmployee) {
                return res.status(400).json({ 
                    error: 'CPF em uso',
                    message: `O CPF ${cleanCpf} já pertence a outro colaborador: ${existingEmployee.name}`
                });
            }
            employee.cpf = cleanCpf;
        }

        // Atualizar os outros campos
        if (name) employee.name = name.trim();
        if (phone !== undefined) employee.phone = phone ? phone.trim() : null;
        if (role) employee.role = role.trim();
        if (access_level) employee.access_level = access_level.trim();
        if (status) employee.status = status.trim();

        await employee.save();

        res.json({ message: 'Colaborador atualizado com sucesso', employee });
    } catch (err) {
        console.error(err);
        if (err.name === 'SequelizeUniqueConstraintError') {
            return res.status(400).json({ error: 'Este CPF já está cadastrado em outro colaborador.' });
        }
        res.status(500).json({ error: 'Erro ao atualizar colaborador' });
    }
});

// ==========================================
// DELETAR (OU DESATIVAR) UM COLABORADOR
// ==========================================
router.delete('/employees/:id', authenticateMiddleware, async (req, res) => {
    const { id } = req.params;

    try {
        const employee = await Employee.findOne({
            where: {
                id,
                storeId: req.store.id
            }
        });

        if (!employee) {
            return res.status(404).json({ error: 'Colaborador não encontrado' });
        }

        // Dica de Ouro para PDV: 
        // Se quiser apenas desativar em vez de apagar do banco:
        // employee.status = 'Inativo';
        // await employee.save();
        
        await employee.destroy();

        res.json({ message: 'Colaborador deletado com sucesso' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Erro ao deletar colaborador' });
    }
});

module.exports = router;