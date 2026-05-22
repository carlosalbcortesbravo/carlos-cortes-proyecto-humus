// Ejecutar DENTRO del contenedor humus-usuarios:
//   docker exec -i humus-usuarios node /tmp/hash_passwords.js
// O en Swarm:
//   docker exec $(docker ps -q -f name=humus_usuarios) node /tmp/hash_passwords.js

const mysql = require('mysql2/promise');
const bcrypt = require('bcrypt');
const SALT_ROUNDS = 10;

const pool = mysql.createPool({
  host: 'humus-mysql',      // nombre del contenedor en la red Docker
  user: 'root',
  password: 'clavesql',
  database: 'humus',
  port: 3306,
  waitForConnections: true,
  connectionLimit: 10
});

async function hashearTodos() {
  const [usuarios] = await pool.query('SELECT usuario, password FROM usuarios');
  console.log(`Hasheando ${usuarios.length} contraseñas...`);

  for (const u of usuarios) {
    if (!u.password.startsWith('$2b$')) {
      const hash = await bcrypt.hash(u.password, SALT_ROUNDS);
      await pool.query('UPDATE usuarios SET password = ? WHERE usuario = ?', [hash, u.usuario]);
      console.log(`  ✅ ${u.usuario} hasheado`);
    } else {
      console.log(`  ⏭  ${u.usuario} ya tiene hash, se omite`);
    }
  }

  console.log('\n✅ Todas las contraseñas hasheadas correctamente.');
  await pool.end();
}

hashearTodos().catch(console.error);