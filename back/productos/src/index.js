const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const productosController = require('./controller/productosController');

const app = express();

app.use(cors());
app.use(morgan('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get('/', (req, res) => {
  res.json({ mensaje: ' Microservicio PRODUCTOS funcionando - puerto 3000' });
});

app.use(productosController);

app.listen(3000, () => {
  
  console.log(' Microservicio PRODUCTOS en puerto 3000');

});