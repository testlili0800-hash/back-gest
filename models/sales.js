const { Sequelize, DataTypes } = require('sequelize');
const sequelize = require('../config/database.js');
const Store = require('./stores.js');

const Sale = sequelize.define('Sale', {
    total_amount: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: false
    },
    payment_method: {
        type: DataTypes.STRING,
        allowNull: false // PIX, Dinheiro, Cartão Crédito, Cartão Débito
    },
    status: {
        type: DataTypes.STRING,
        defaultValue: 'Concluída' // Concluída, Cancelada
    },
    created_at: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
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
    tableName: 'sales',
    timestamps: false
});

module.exports = Sale;