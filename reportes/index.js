const express = require('express');
const cors    = require('cors');
const fs      = require('fs');
const path    = require('path');

const app    = express();
const PORT   = 3003;
const OUTPUT = '/spark-output';

app.use(cors());
app.use(express.json());

function leerJSON(nombre) {
  const ruta = path.join(OUTPUT, nombre);
  if (!fs.existsSync(ruta)) return null;
  return JSON.parse(fs.readFileSync(ruta, 'utf8'));
}

// GET /reportes — todos los reportes juntos
app.get('/reportes', (req, res) => {
  const resumen        = leerJSON('resumen.json');
  const topCategorias  = leerJSON('top_categorias.json');
  const porRegion      = leerJSON('por_region.json');
  const porMes         = leerJSON('por_mes.json');
  const metodosPago    = leerJSON('metodos_pago.json');
  const topProductos   = leerJSON('top_productos.json');

  if (!resumen) {
    return res.status(503).json({
      error: 'Los reportes de Spark aún no están listos. Intenta en unos segundos.'
    });
  }

  res.json({ resumen, topCategorias, porRegion, porMes, metodosPago, topProductos });
});

// Endpoints individuales
app.get('/reportes/resumen',       (req, res) => { const d = leerJSON('resumen.json');       d ? res.json(d) : res.status(503).json({ error: 'No listo' }); });
app.get('/reportes/categorias',    (req, res) => { const d = leerJSON('top_categorias.json'); d ? res.json(d) : res.status(503).json({ error: 'No listo' }); });
app.get('/reportes/region',        (req, res) => { const d = leerJSON('por_region.json');    d ? res.json(d) : res.status(503).json({ error: 'No listo' }); });
app.get('/reportes/mensual',       (req, res) => { const d = leerJSON('por_mes.json');       d ? res.json(d) : res.status(503).json({ error: 'No listo' }); });
app.get('/reportes/pagos',         (req, res) => { const d = leerJSON('metodos_pago.json');  d ? res.json(d) : res.status(503).json({ error: 'No listo' }); });
app.get('/reportes/top-productos', (req, res) => { const d = leerJSON('top_productos.json'); d ? res.json(d) : res.status(503).json({ error: 'No listo' }); });

app.listen(PORT, () => console.log(`✅ MS Reportes corriendo en puerto ${PORT}`));