'use strict';

const { DataTypes } = require('sequelize');
const sequelize = require('../config/database.js');

const Product = sequelize.define('Product', {
    name: {
        type: DataTypes.STRING,
        allowNull: false
    },
    price: {
        type: DataTypes.DECIMAL(10, 2), 
        allowNull: false,
        defaultValue: 0.00
    },
    cost_price: {
        type: DataTypes.DECIMAL(10, 2), 
        allowNull: true,
        defaultValue: 0.00
    },
    quantity: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0
    },
    min_stock: {
        type: DataTypes.INTEGER, 
        allowNull: false,
        defaultValue: 5
    },
    expiration_date: {
        type: DataTypes.DATEONLY, 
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
        defaultValue: 'Ativo' 
    },
    // ✅ Adicionamos o categoryId de volta como uma coluna normal
    // Assim a sua rota consegue buscar ele sem dar erro!
    categoryId: {
        type: DataTypes.INTEGER,
        allowNull: true
    },
    created_at: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: sequelize.literal('CURRENT_TIMESTAMP')
    }
}, {
    tableName: 'products',
    timestamps: false
});

// ==========================================
// BLOCO DE ASSOCIAÇÕES
// ==========================================
Product.associate = function(models) {
    // Um Produto pertence a uma Loja (Store)
    // O Sequelize vai criar o storeId automaticamente por causa dessa linha
    Product.belongsTo(models.Store, {
        foreignKey: 'storeId',
        as: 'store'
    });

    Product.belongsToMany(models.Promotion, {
        through: 'promotion_products', // Deve ser o mesmo nome que você colocou lá!
        as: 'promotions',
        foreignKey: 'productId'
    });

    Product.belongsTo(models.Category, {
        foreignKey: 'categoryId',
        as: 'category'
    });

    // Quando você criar o seu models/category.js, você pode descomentar isso:
    /*
    if (models.Category) {
        Product.belongsTo(models.Category, {
            foreignKey: 'categoryId',
            as: 'category'
        });
    }
    */
};

module.exports = Product;