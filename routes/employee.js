const express = require('express');
// ⚠️ MUDANÇA: Importando o modelo Employee do index.js
const { Employee } = require('../models'); 
const authenticateMiddleware = require('../middleware/auth.js');

const router = express.Router();

// ==========================================
// REGISTRAR UM NOVO COLABORADOR
// ==========================================
router.post('/registerEmployee', authenticateMiddleware, async (req, res) => {
    // Recebendo os novos campos baseados no front-end do PDV
    const { name, cpf, phone, role, access_level, status } = req.body;

    // Validação básica dos campos obrigatórios
    if (!name || !role || !access_level) {
        return res.status(400).json({ error: 'Campos obrigatórios ausentes: name, role, access_level' });
    }

    try {
        const employee = await Employee.create({
            name: name.trim(),
            cpf: cpf ? cpf.trim() : null,
            phone: phone ? phone.trim() : null,
            role: role.trim(),
            access_level: access_level.trim(),
            status: status ? status.trim() : 'Ativo',
            // Associar à loja autenticada
            storeId: req.store.id 
        });
        
        res.status(201).json({ message: 'Colaborador registrado com sucesso', employee });
    } catch (err) {
        console.error(err);
        // Tratamento para caso tente cadastrar um CPF já existente (Unique Constraint)
        if (err.name === 'SequelizeUniqueConstraintError') {
            return res.status(400).json({ error: 'Este CPF já está cadastrado.' });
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
            where: { storeId: req.store.id }, // Filtra pela loja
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
                storeId: req.store.id // Garante que o colaborador pertence à loja autenticada
            }
        });

        if (!employee) {
            return res.status(404).json({ error: 'Não autorizado: Colaborador não encontrado' });
        }

        // Atualizar os campos se eles forem enviados
        if (name) employee.name = name.trim();
        if (cpf !== undefined) employee.cpf = cpf ? cpf.trim() : null;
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
// DELETAR UM COLABORADOR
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

        // Ao invés de deletar, uma boa prática em sistemas PDV é apenas mudar o status para inativo,
        // mas mantive o destroy() para seguir a sua lógica original.
        await employee.destroy();

        res.json({ message: 'Colaborador deletado com sucesso' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Erro ao deletar colaborador' });
    }
});

module.exports = router;