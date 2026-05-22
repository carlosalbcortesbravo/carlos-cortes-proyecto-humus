const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const ordenesController = require('./controllers/ordenesController');

const app = express();

app.use(cors());
app.use(morgan('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get('/', (req, res) => {
  res.json({ mensaje: ' Microservicio ÓRDENES funcionando - puerto 3002' });
});

app.use(ordenesController);

app.listen(3002, () => {

  console.log(' Microservicio ÓRDENES en puerto 3002');

});