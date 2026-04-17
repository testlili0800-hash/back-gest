const { Sequelize, DataTypes } = require('sequelize');
const sequelize = require('../config/database.js');
const Store = require('./stores.js'); // Mudamos de Restaurant para Store
const Category = require('./categories.js'); // Produtos geralmente pertencem a categorias

const Product = sequelize.define('Product', {
    name: {
        type: DataTypes.STRING,
        allowNull: false
    },
    price: {
        type: DataTypes.DECIMAL(10, 2), // Preço de venda
        allowNull: false,
        defaultValue: 0.00
    },
    cost_price: {
        type: DataTypes.DECIMAL(10, 2), // Preço de custo (usado para calcular o "Lucro Bruto" no Dashboard)
        allowNull: true,
        defaultValue: 0.00
    },
    quantity: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0
    },
    min_stock: {
        type: DataTypes.INTEGER, // Dispara o alerta de "Estoque Baixo" no Dashboard
        allowNull: false,
        defaultValue: 5
    },
    expiration_date: {
        type: DataTypes.DATEONLY, // Para o alerta de "Validade"
        allowNull: true
    },
    barcode: {
        type: DataTypes.STRING,
        allowNull: true,
        unique: true
    },
    status: {
        type: DataTypes.STRING,
        allowNull: false,
        defaultValue: 'Ativo' // Ativo ou Inativo
    },
    created_at: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
    },
    categoryId: {
        type: DataTypes.INTEGER,
        allowNull: true,
        references: {
            model: Category,
            key: 'id'
        }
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
    tableName: 'products',
    timestamps: false
});

module.exports = Product;