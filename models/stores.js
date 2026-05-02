'use strict';

// 1. Importe o Sequelize e a sua conexão no topo do arquivo
const { DataTypes } = require('sequelize');
const sequelize = require('../config/database'); // Verifique se o caminho está correto!

// 2. Crie o modelo diretamente
const Store = sequelize.define('Store', {
  name: {
    type: DataTypes.STRING,
    allowNull: false
  },
   password: {
    type: DataTypes.STRING,
    allowNull: false
  },
   licenseKey: {
    type: DataTypes.STRING,
    allowNull: true
  },
   licenseExpiration: {
    type: DataTypes.DATE,
    allowNull: true
  },
  licenseStatus: {
    type: DataTypes.STRING,
    defaultValue: 'active'
  },
  cnpj: {
    type: DataTypes.STRING,
    allowNull: true
  },
  phone: {
    type: DataTypes.STRING,
    allowNull: true
  },
  email: {
    type: DataTypes.STRING,
    allowNull: true
  },
  address: {
    type: DataTypes.STRING,
    allowNull: true
  },
  segment: {
    type: DataTypes.STRING,
    allowNull: true 
  },
  active: {
    type: DataTypes.BOOLEAN,
    defaultValue: true
  },
  created_at: {
    type: DataTypes.DATE,
    allowNull: false,
    defaultValue: sequelize.literal('CURRENT_TIMESTAMP')
  }
}, {
  tableName: 'stores',
  timestamps: false
});

// ==========================================
// BLOCO DE ASSOCIAÇÕES
// ==========================================
Store.associate = function(models) {
  // Uma Loja (Store) tem muitos Produtos (Product)
  Store.hasMany(models.Product, {
    foreignKey: 'storeId',
    as: 'products'
  });

  // Uma Loja (Store) tem muitos Funcionários (Employee)
  Store.hasMany(models.Employee, {
    foreignKey: 'storeId',
    as: 'employees'
  });

  // Uma Loja (Store) tem muitas Transações Financeiras (Transaction)
  Store.hasMany(models.Transaction, { // ⚠️ Atenção: veja se no index.js você usou "Transaction" ou "Transactions"
    foreignKey: 'storeId',
    as: 'transactions'
  });

  // Uma Loja (Store) tem muitas Vendas do PDV (Sale)
  Store.hasMany(models.Sale, { // ⚠️ Atenção: veja se no index.js você usou "Sale" ou "Sales"
    foreignKey: 'storeId',
    as: 'sales'
  });

  Store.hasMany(models.CashShift, {
    foreignKey: 'storeId',
    as: 'cashShifts'
});

Store.hasMany(models.Promotion, {
    foreignKey: 'storeId',
    as: 'promotions'
  });

  Store.hasMany(models.Category, {
    foreignKey: 'storeId',
    as: 'categories'
  });
};

// 3. Exporte o modelo pronto
module.exports = Store;