const { Sequelize, DataTypes } = require('sequelize');
const sequelize = require('../config/database.js');
const Store = require('./stores.js');

const Employee = sequelize.define('Employee', {
    name: {
        type: DataTypes.STRING,
        allowNull: false
    },
    cpf: {
        type: DataTypes.STRING,
        allowNull: true,
        unique: true
    },
    phone: {
        type: DataTypes.STRING,
        allowNull: true
    },
    role: {
        type: DataTypes.STRING,
        allowNull: false // Ex: Gerente, Caixa, Atendente
    },
    access_level: {
        type: DataTypes.STRING,
        allowNull: false // Ex: Administrador, Operador, Sem Acesso
    },
    status: {
        type: DataTypes.STRING,
        allowNull: false,
        defaultValue: 'Ativo' // Ativo ou Inativo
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
    tableName: 'employees',
    timestamps: false
});
// Dentro de models/employees.js
Employee.associate = (models) => {
  Employee.belongsTo(models.Store, {  // <-- Tem que ser models.Store
    foreignKey: 'storeId',
    as: 'store'
  });
};


module.exports = Employee;