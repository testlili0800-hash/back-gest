'use strict';

const { DataTypes } = require('sequelize');
const sequelize = require('../config/database.js');

const CashShift = sequelize.define('CashShift', {
    opening_balance: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: false,
        defaultValue: 0.00,
        comment: 'Valor inicial de troco ao abrir o caixa'
    },
    opening_time: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: sequelize.literal('CURRENT_TIMESTAMP')
    },
    closing_balance_expected: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: true,
        comment: 'Valor que o sistema calculou (Abertura + Vendas - Saídas)'
    },
    closing_balance_actual: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: true,
        comment: 'Valor que o operador realmente contou na gaveta'
    },
    closing_time: {
        type: DataTypes.DATE,
        allowNull: true
    },
    status: {
        type: DataTypes.STRING,
        allowNull: false,
        defaultValue: 'Aberto', // Pode ser 'Aberto' ou 'Fechado'
    },
    notes: {
        type: DataTypes.TEXT,
        allowNull: true,
        comment: 'Observações sobre quebras de caixa ou sangrias'
    }
}, {
    tableName: 'cash_shifts',
    timestamps: false
});

// ==========================================
// BLOCO DE ASSOCIAÇÕES
// ==========================================
CashShift.associate = function(models) {
    // Um Turno pertence a uma Loja
    CashShift.belongsTo(models.Store, {
        foreignKey: 'storeId',
        as: 'store'
    });

    // Um Turno é aberto por um Colaborador (Opcional, mas recomendado)
    CashShift.belongsTo(models.Employee, {
        foreignKey: 'employeeId',
        as: 'openedBy'
    });
};

module.exports = CashShift;