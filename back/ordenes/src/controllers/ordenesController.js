const express = require('express');
const router = express.Router();
const axios = require('axios');
const ordenesModel = require('../models/ordenesModel');

const USUARIOS_URL = 'http://usuarios:3001';
const PRODUCTOS_URL = 'http://productos:3000';

// GET /ordenes — Todas las órdenes
router.get('/ordenes', async (req, res) => {
  try {
    const ordenes = await ordenesModel.obtenerTodas();
    res.json(ordenes);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET /ordenes/:id — Una orden
router.get('/ordenes/:id', async (req, res) => {
  try {
    const orden = await ordenesModel.obtenerPorId(req.params.id);
    if (!orden) return res.status(404).json({ error: 'Orden no encontrada' });
    res.json(orden);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST /ordenes — Crear orden
router.post('/ordenes', async (req, res) => {
  try {
    const { usuario, items, direccionEntrega, metodoPago = 'efectivo' } = req.body;

    if (!usuario || !items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'usuario e items son requeridos' });
    }

    // 1. Obtener datos del usuario
    let usuarioData;
    try {
      const respUsuario = await axios.get(`${USUARIOS_URL}/usuarios/${usuario}`);
      usuarioData = respUsuario.data;
    } catch {
      return res.status(404).json({ error: `Usuario "${usuario}" no encontrado` });
    }

    // 2. Validar productos y calcular total
    let precioTotal = 0;
    const itemsCompletos = [];

    for (const item of items) {
      if (!item.id || !item.cantidad || item.cantidad <= 0) {
        return res.status(400).json({ error: 'Cada item debe tener id y cantidad válida' });
      }

      let producto;
      try {
        const respProducto = await axios.get(`${PRODUCTOS_URL}/productos/${item.id}`);
        producto = respProducto.data;
      } catch {
        return res.status(404).json({ error: `Producto con id ${item.id} no encontrado` });
      }

      if (producto.cantidad < item.cantidad) {
        return res.status(400).json({
          error: `Stock insuficiente para "${producto.nombre}". Disponible: ${producto.cantidad}`
        });
      }

      precioTotal += parseFloat(producto.precio) * item.cantidad;
      itemsCompletos.push({
        id: producto.id,
        nombre: producto.nombre,
        precio: producto.precio,
        cantidad: item.cantidad
      });
    }

    // 3. Crear la orden
    const result = await ordenesModel.crear({
      nombreCliente: usuarioData.nombre,
      emailCliente: usuarioData.email,
      telefonoCliente: usuarioData.telefono || '',
      direccionEntrega: direccionEntrega || '',
      precioTotal,
      metodoPago,
      items: itemsCompletos
    });

    // 4. Descontar stock
    for (const item of itemsCompletos) {
      await axios.put(`${PRODUCTOS_URL}/productos/${item.id}/reducir-stock`, {
        cantidad: item.cantidad
      });
    }

    res.status(201).json({
      mensaje: 'Orden creada exitosamente',
      ordenId: result.insertId,
      total: precioTotal,
      items: itemsCompletos
    });

  } catch (error) {
    console.error('Error creando orden:', error.message);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// PUT /ordenes/:id/estado — Cambiar estado
router.put('/ordenes/:id/estado', async (req, res) => {
  try {
    const { estado } = req.body;
    const estadosValidos = ['pendiente', 'pagado', 'en_camino', 'entregado'];
    if (!estadosValidos.includes(estado)) {
      return res.status(400).json({ error: 'Estado no válido' });
    }
    const orden = await ordenesModel.obtenerPorId(req.params.id);
    if (!orden) return res.status(404).json({ error: 'Orden no encontrada' });
    await ordenesModel.actualizarEstado(req.params.id, estado);
    res.json({ mensaje: `Orden actualizada a: ${estado}` });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// DELETE /ordenes/:id — Eliminar orden
router.delete('/ordenes/:id', async (req, res) => {
  try {
    const orden = await ordenesModel.obtenerPorId(req.params.id);
    if (!orden) return res.status(404).json({ error: 'Orden no encontrada' });
    await ordenesModel.eliminar(req.params.id);
    res.json({ mensaje: 'Orden eliminada' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;