const mysql = require('mysql2/promise');
const bcrypt = require('bcrypt');
const SALT_ROUNDS = 10;

const pool = mysql.createPool({
  host: 'mysql',
  user: 'root',
  password: 'clavesql',
  database: 'humus',
  port: 3306,
  waitForConnections: true,
  connectionLimit: 10
});

pool.getConnection()
  .then(conn => { console.log(' Usuarios DB conectada'); conn.release(); })
  .catch(err => console.error(' Error DB:', err.message));

const usuariosModel = {
  async obtenerTodos() {
    const [rows] = await pool.query(
      'SELECT usuario, nombre, email, rol, fecha_creacion FROM usuarios'
    );
    return rows;
  },

  async obtenerPorUsuario(usuario) {
    const [rows] = await pool.query(
      'SELECT * FROM usuarios WHERE usuario = ?', [usuario]
    );
    return rows[0];
  },

  async verificarExistencia(usuario, email) {
    const [rows] = await pool.query(
      'SELECT usuario, email FROM usuarios WHERE usuario = ? OR email = ?',
      [usuario, email]
    );
    return {
      usuarioExiste: rows.some(r => r.usuario === usuario),
      emailExiste: rows.some(r => r.email === email)
    };
  },

  async crear(usuario, nombre, email, password, rol = 'cliente') {
    const hash = await bcrypt.hash(password, SALT_ROUNDS);
    const [result] = await pool.query(
      'INSERT INTO usuarios (usuario, nombre, email, password, rol) VALUES (?, ?, ?, ?, ?)',
      [usuario, nombre, email, hash, rol]
    );
    return result;
  },

  async actualizar(usuario, datos) {
    if (datos.password) {
      datos.password = await bcrypt.hash(datos.password, SALT_ROUNDS);
    }
    const campos = Object.keys(datos).map(k => `${k} = ?`).join(', ');
    const valores = [...Object.values(datos), usuario];
    const [result] = await pool.query(
      `UPDATE usuarios SET ${campos} WHERE usuario = ?`, valores
    );
    return result;
  },

  async eliminar(usuario) {
    const [result] = await pool.query(
      'DELETE FROM usuarios WHERE usuario = ?', [usuario]
    );
    return result;
  },

  async validarCredenciales(usuario, password) {
    const user = await this.obtenerPorUsuario(usuario);
    if (!user) return null;
    const ok = await bcrypt.compare(password, user.password);
    if (!ok) return null;
    return user;
  },


  async validarCredencialesPorEmail(email, password) {
    const [rows] = await pool.query(
      'SELECT * FROM usuarios WHERE email = ?',
      [email]
    );

    const user = rows[0];
    if (!user) return null;

    const ok = await bcrypt.compare(password, user.password);
    if (!ok) return null;

    return user;
  }
};

module.exports = usuariosModel;