const mysql = require('mysql2/promise');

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
  .then(conn => {
    console.log('✅ Productos DB conectada - puerto 3306');
    conn.release();
  })
  .catch(err => console.error(' Error DB Productos:', err.message));

const productosModel = {
  async obtenerTodos() {
    const [rows] = await pool.query('SELECT * FROM productos ORDER BY id');
    return rows;
  },

  async obtenerPorId(id) {
    const [rows] = await pool.query('SELECT * FROM productos WHERE id = ?', [id]);
    return rows[0];
  },

  async crear(nombre, precio, cantidad) {
    const [result] = await pool.query(
      'INSERT INTO productos (nombre, precio, cantidad) VALUES (?, ?, ?)',
      [nombre, precio, cantidad]
    );
    return result;
  },

  async actualizar(id, nombre, precio, cantidad) {
    const [result] = await pool.query(
      'UPDATE productos SET nombre = ?, precio = ?, cantidad = ? WHERE id = ?',
      [nombre, precio, cantidad, id]
    );
    return result;
  },

  async reducirStock(id, cantidad) {
    const [rows] = await pool.query('SELECT cantidad FROM productos WHERE id = ?', [id]);
    if (!rows[0]) throw new Error('Producto no encontrado');
    if (rows[0].cantidad < cantidad) throw new Error('Stock insuficiente');
    const [result] = await pool.query(
      'UPDATE productos SET cantidad = cantidad - ? WHERE id = ?',
      [cantidad, id]
    );
    return result;
  },

  async eliminar(id) {
    const [result] = await pool.query('DELETE FROM productos WHERE id = ?', [id]);
    return result;
  }
};

module.exports = productosModel;