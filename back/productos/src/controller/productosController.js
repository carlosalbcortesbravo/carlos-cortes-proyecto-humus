const express = require('express');
const router = express.Router();
const productosModel = require('../models/productosModel');

// GET /productos — Todos los productos
router.get('/productos', async (req, res) => {
  try {
    const productos = await productosModel.obtenerTodos();
    res.json(productos);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET /productos/:id — Un producto
router.get('/productos/:id', async (req, res) => {
  try {
    const producto = await productosModel.obtenerPorId(req.params.id);
    if (!producto) return res.status(404).json({ error: 'Producto no encontrado' });
    res.json(producto);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST /productos — Crear producto
router.post('/productos', async (req, res) => {
  try {
    const { nombre, precio, cantidad } = req.body;
    if (!nombre || precio === undefined || cantidad === undefined) {
      return res.status(400).json({ error: 'nombre, precio y cantidad son requeridos' });
    }
    const result = await productosModel.crear(nombre, precio, cantidad);
    res.status(201).json({ mensaje: 'Producto creado', id: result.insertId });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// PUT /productos/:id — Actualizar producto
router.put('/productos/:id', async (req, res) => {
  try {
    const { nombre, precio, cantidad } = req.body;
    const producto = await productosModel.obtenerPorId(req.params.id);
    if (!producto) return res.status(404).json({ error: 'Producto no encontrado' });
    await productosModel.actualizar(
      req.params.id,
      nombre ?? producto.nombre,
      precio ?? producto.precio,
      cantidad ?? producto.cantidad
    );
    res.json({ mensaje: 'Producto actualizado' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// PUT /productos/:id/reducir-stock — Reducir stock (usado por Órdenes)
router.put('/productos/:id/reducir-stock', async (req, res) => {
  try {
    const { cantidad } = req.body;
    if (!cantidad || cantidad <= 0) {
      return res.status(400).json({ error: 'Cantidad inválida' });
    }
    await productosModel.reducirStock(req.params.id, cantidad);
    res.json({ mensaje: 'Stock actualizado' });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// DELETE /productos/:id — Eliminar producto
router.delete('/productos/:id', async (req, res) => {
  try {
    const producto = await productosModel.obtenerPorId(req.params.id);
    if (!producto) return res.status(404).json({ error: 'Producto no encontrado' });
    await productosModel.eliminar(req.params.id);
    res.json({ mensaje: 'Producto eliminado' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;