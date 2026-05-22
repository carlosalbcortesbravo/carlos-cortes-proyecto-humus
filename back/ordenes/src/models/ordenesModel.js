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
    console.log(' Órdenes DB conectada - puerto 3306');
    conn.release();
  })
  .catch(err => console.error('Error DB Órdenes:', err.message));

const ordenesModel = {
  async obtenerTodas() {
    const [rows] = await pool.query('SELECT * FROM ordenes ORDER BY fecha_creacion DESC');
    return rows;
  },

  async obtenerPorId(id) {
    const [rows] = await pool.query('SELECT * FROM ordenes WHERE id = ?', [id]);
    return rows[0];
  },

  async crear(orden) {
    const {
      nombreCliente, emailCliente, telefonoCliente,
      direccionEntrega, precioTotal, metodoPago, items
    } = orden;
    const [result] = await pool.query(
      `INSERT INTO ordenes 
       (nombre_cliente, email_cliente, telefono_cliente, direccion_entrega, 
        precio_total, metodo_pago, estado, items)
       VALUES (?, ?, ?, ?, ?, ?, 'pendiente', ?)`,
      [nombreCliente, emailCliente, telefonoCliente, direccionEntrega,
       precioTotal, metodoPago, JSON.stringify(items)]
    );
    return result;
  },

  async actualizarEstado(id, estado) {
    const [result] = await pool.query(
      'UPDATE ordenes SET estado = ? WHERE id = ?',
      [estado, id]
    );
    return result;
  },

  async eliminar(id) {
    const [result] = await pool.query('DELETE FROM ordenes WHERE id = ?', [id]);
    return result;
  }
};

module.exports = ordenesModel;