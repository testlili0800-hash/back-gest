// models/index.js

// 1. Importa a conexão
const sequelize = require('../config/database'); 

// 2. Importa os modelos manualmente
// (⚠️ Dica: Verifique se os nomes dos arquivos estão no plural ou singular, 
// ex: './stores' ou './store'. O que importar aqui tem que bater com o nome do arquivo)
const Store = require('./stores');
const Employee = require('./employees');
const Product = require('./products');
const Sales = require('./sales');
const Transactions = require('./transactions');

// 3. Coloca TODOS os modelos juntos em um único objeto chamado 'db'
const db = {
  Store,
  Employee,
  Product,
  Sales,
  Transactions
};

// 4. Executa as associações passando o objeto 'db' INTEIRO para todos eles!
// Assim, o Employee enxerga a Store, a Store enxerga o Product, etc.
if (db.Store.associate) db.Store.associate(db);
if (db.Employee.associate) db.Employee.associate(db);
if (db.Product.associate) db.Product.associate(db);
if (db.Sales.associate) db.Sales.associate(db);
if (db.Transactions.associate) db.Transactions.associate(db);

// 5. Adiciona a conexão ao objeto e exporta tudo para o server.js
db.sequelize = sequelize;

module.exports = db;