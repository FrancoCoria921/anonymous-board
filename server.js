require('dotenv').config();
const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const helmet = require('helmet');
const mongoose = require('mongoose');

const app = express();

// Configuración de seguridad
app.use(helmet({
  frameguard: { action: 'sameorigin' },
  dnsPrefetchControl: { allow: false }
}));

app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// Servir archivos estáticos
app.use(express.static('public'));

// Conectar a MongoDB
mongoose.connect(process.env.DB, { 
  useNewUrlParser: true, 
  useUnifiedTopology: true 
});

// Rutas API
const apiRoutes = require('./routes/api');
app.use('/api', apiRoutes);

// Rutas para vistas
app.get('/', (req, res) => {
  res.sendFile(__dirname + '/views/index.html');
});

app.get('/b/:board', (req, res) => {
  res.sendFile(__dirname + '/views/board.html');
});

app.get('/b/:board/:threadid', (req, res) => {
  res.sendFile(__dirname + '/views/thread.html');
});

const listener = app.listen(process.env.PORT || 3000, () => {
  console.log('Tu app está escuchando en el puerto ' + listener.address().port);
});

module.exports = app;