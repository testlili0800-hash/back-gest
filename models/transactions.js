const { Sequelize, DataTypes } = require('sequelize');
const sequelize = require('../config/database.js');
const Store = require('./stores.js');

const Transaction = sequelize.define('Transaction', {
    description: {
        type: DataTypes.STRING,
        allowNull: false
    },
    type: {
        type: DataTypes.ENUM('Receita', 'Despesa'),
        allowNull: false
    },
    amount: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: false
    },
    date: {
        type: DataTypes.DATEONLY, // Somente a data (AAAA-MM-DD)
        allowNull: false,
        defaultValue: Sequelize.NOW
    },
    payment_method: {
        type: DataTypes.STRING, // Dinheiro, PIX, Cartão (Opcional, útil para receitas)
        allowNull: true
    },
    storeId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
            model: Store,
            key: 'id'
        }
    }
}, {
    tableName: 'transactions',
    timestamps: false
});

module.exports = Transaction;