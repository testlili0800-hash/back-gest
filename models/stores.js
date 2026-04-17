'use strict';

module.exports = (sequelize, DataTypes) => {
  const Store = sequelize.define('Store', {
    name: {
      type: DataTypes.STRING,
      allowNull: false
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
    Store.hasMany(models.Transaction, {
      foreignKey: 'storeId',
      as: 'transactions'
    });

    // Uma Loja (Store) tem muitas Vendas do PDV (Sale)
    Store.hasMany(models.Sale, {
      foreignKey: 'storeId',
      as: 'sales'
    });
  };

  return Store;
};