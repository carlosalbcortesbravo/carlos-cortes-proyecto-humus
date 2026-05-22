const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const usuariosController = require('./controllers/usuariosController');

const app = express();
app.use(cors());
app.use(morgan('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get('/', (req, res) => res.json({ mensaje: ' Usuarios OK - puerto 3001' }));
app.use(usuariosController);

app.listen(3001, () => {
  
  console.log(' Microservicio USUARIOS en puerto 3001');
  
});