// models/index.js

// 1. Importa a conexão
const sequelize = require('../config/database'); 

// 2. Importa os modelos manualmente
const Store = require('./stores');
const Employee = require('./employees');
const Product = require('./products');
const Sale = require('./sales');
const Transaction = require('./transactions');
const CashShift = require('./cashShifts');
const Promotion = require('./promotions') ;
const Category = require('./categories')// Corrigido para CashShift (com 'f' e sem 's')

// 3. Coloca TODOS os modelos juntos em um único objeto chamado 'db'
const db = {
  Store,
  Employee,
  Product,
  Sale,
  Transaction,
  CashShift ,
  Promotion,
  Category// Corrigido
};

// 4. Executa as associações passando o objeto 'db' INTEIRO para todos eles!
if (db.Store.associate) db.Store.associate(db);
if (db.Employee.associate) db.Employee.associate(db);
if (db.Product.associate) db.Product.associate(db);

// ⚠️ Corrigido de db.Sales para db.Sale
if (db.Sale.associate) db.Sale.associate(db); 

// ⚠️ Corrigido de db.Transactions para db.Transaction
if (db.Transaction.associate) db.Transaction.associate(db); 

// Corrigido para CashShift
if (db.CashShift.associate) db.CashShift.associate(db); 

if (db.Promotion.associate) db.Promotion.associate(db);
if (db.Category.associate) db.Category.associate(db);


// 5. Adiciona a conexão ao objeto e exporta tudo para o server.js
db.sequelize = sequelize;

module.exports = db;