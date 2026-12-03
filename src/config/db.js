const mysql = require('mysql2/promise');

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || 'binaa',
  database: process.env.DB_NAME || 'db_mercaa',
  waitForConnections: true,
  connectionLimit: 10,
});

module.exports = pool;
