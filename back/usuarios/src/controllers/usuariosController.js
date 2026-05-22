const express = require('express');
const router = express.Router();
const usuariosModel = require('../models/usuariosModel');

router.get('/usuarios', async (req, res) => {
  try {
    const usuarios = await usuariosModel.obtenerTodos();
    res.json(usuarios);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.get('/usuarios/:usuario', async (req, res) => {
  try {
    const u = await usuariosModel.obtenerPorUsuario(req.params.usuario);
    if (!u) return res.status(404).json({ error: 'Usuario no encontrado' });
    const { password, ...sin } = u;
    res.json(sin);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.post('/usuarios/validar', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password)
      return res.status(400).json({ error: 'Usuario y contraseña requeridos' });
    const u = await usuariosModel.validarCredencialesPorEmail(email, password);
    if (!u) return res.status(401).json({ valido: false, mensaje: 'Credenciales inválidas' });
    res.json({ valido: true, usuario: u.usuario, nombre: u.nombre, email: u.email, rol: u.rol });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.post('/usuarios', async (req, res) => {
  try {
    const { usuario, nombre, email, password, rol } = req.body;
    if (!usuario || !nombre || !email || !password)
      return res.status(400).json({ error: 'Todos los campos son requeridos' });
    if (usuario.length < 4)
      return res.status(400).json({ error: 'Usuario mínimo 4 caracteres' });
    const emailRgx = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRgx.test(email))
      return res.status(400).json({ error: 'Email no válido' });
    const existe = await usuariosModel.verificarExistencia(usuario, email);
    if (existe.usuarioExiste)
      return res.status(400).json({ error: 'El usuario ya existe' });
    if (existe.emailExiste)
      return res.status(400).json({ error: 'El email ya está registrado' });
    await usuariosModel.crear(usuario, nombre, email, password, rol || 'cliente');
    res.status(201).json({ mensaje: 'Usuario creado', usuario: { usuario, nombre, email } });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.put('/usuarios/:usuario', async (req, res) => {
  try {
    const existe = await usuariosModel.obtenerPorUsuario(req.params.usuario);
    if (!existe) return res.status(404).json({ error: 'Usuario no encontrado' });
    const { nombre, email, password, rol } = req.body;
    const datos = {};
    if (nombre) datos.nombre = nombre;
    if (email) datos.email = email;
    if (password) datos.password = password;
    if (rol) datos.rol = rol;
    if (!Object.keys(datos).length)
      return res.status(400).json({ error: 'Sin datos para actualizar' });
    await usuariosModel.actualizar(req.params.usuario, datos);
    res.json({ mensaje: 'Usuario actualizado' });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.delete('/usuarios/:usuario', async (req, res) => {
  try {
    const existe = await usuariosModel.obtenerPorUsuario(req.params.usuario);
    if (!existe) return res.status(404).json({ error: 'Usuario no encontrado' });
    await usuariosModel.eliminar(req.params.usuario);
    res.json({ mensaje: 'Usuario eliminado' });
  } catch (e) { res.status(500).json({ error: e.message }); }
});



module.exports = router;