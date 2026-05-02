require('dotenv').config();
const express = require('express');
const helmet = require('helmet');
const morgan = require('morgan');
const cors = require('cors');
const https = require('https'); 
const fs = require('fs'); 

// ⚠️ MUDANÇA 1: Importa apenas o banco central (ele já traz todos os modelos e associações do index.js)
const db = require('./models');

// ⚠️ MUDANÇA 2: Importando as rotas da nossa nova arquitetura de PDV/Varejo
const storeRoutes = require('./routes/store'); // (Antigo restaurants.js)
const employeeRoutes = require('./routes/employee'); // (Antigo users.js)
const productRoutes = require('./routes/products');
const salesRoutes = require('./routes/sales'); // PDV (Nova)
const transactionRoutes = require('./routes/transactions'); // Financeiro (Nova)
const dashboardRoutes = require('./routes/dashboard'); // Indicadores (Nova)
const cashShiftsRoutes = require('./routes/cashShifts');
const promotionsRoutes = require('./routes/promotions');
const categoriesRoutes = require('./routes/categories');

const app = express();
const port = process.env.PORT || 3000;

// ==========================================
// CONFIGURAÇÕES E MIDDLEWARES
// ==========================================

// Configurar CORS (descomente e ajuste conforme necessário)
// app.use(cors({
//   origin: ['https://meuapp.com', 'https://localhost:3000'],
//   methods: ['GET', 'POST', 'PUT', 'DELETE'],
//   credentials: true
// }));
app.set('trust proxy', 1);

// Configurar Helmet com HSTS
app.use(helmet({
  hsts: {
    maxAge: 31536000, // 1 ano
    includeSubDomains: true,
    preload: true
  },
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'"]
    }
  }
}));

app.use(morgan('combined'));
app.use(express.json());

// ==========================================
// BANCO DE DADOS
// ==========================================

// Testar conexão com o banco
db.sequelize.authenticate()
  .then(() => console.log('✅ Connected to MySQL'))
  .catch(err => console.error('❌ Error connecting to MySQL:', err));

// Sincronizar modelos com o banco (alter: true não apaga seus dados ao reiniciar)
db.sequelize.sync({ force: true }).then(() => {
  console.log('📦 Tables synchronized');
});

// ==========================================
// REGISTRO DE ROTAS
// ==========================================

// É uma boa prática agrupar tudo debaixo de '/api'
app.use('/api', storeRoutes);
app.use('/api', employeeRoutes);
app.use('/api', productRoutes);
app.use('/api', salesRoutes);
app.use('/api/finance', transactionRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/', cashShiftsRoutes);
app.use('/api/', promotionsRoutes);
app.use('/api/', categoriesRoutes);

// Route: Health check
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'OK', message: 'Servidor rodando e banco conectado' });
});

// ==========================================
// INICIALIZAÇÃO DO SERVIDOR
// ==========================================

// Carregar certificados TLS (Descomente quando tiver os certificados SSL)
// const options = {
//   key: fs.readFileSync('key.pem'), 
//   cert: fs.readFileSync('cert.pem') 
// };

// Iniciar servidor HTTP/HTTPS
// https.createServer(options, app).listen(port, () => {
app.listen(port, () => {
  console.log(`🚀 Server running at http://localhost:${port}`);
});