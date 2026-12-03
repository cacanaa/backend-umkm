const express = require('express');
const router = express.Router();
const pool = require('../config/db');

router.get('/bands', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM bands ORDER BY name ASC');
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: 'Gagal mengambil daftar band' });
  }
});

router.post('/bands', async (req, res) => {
  const { name, genre, description, image_url } = req.body;
  if (!name || !name.trim()) {
    return res.status(400).json({ error: 'Nama band wajib diisi' });
  }
  try {
    const [result] = await pool.query(
      'INSERT INTO bands (name, genre, description, image_url) VALUES (?, ?, ?, ?)',
      [name.trim(), genre || '', description || '', image_url || '']
    );
    const [rows] = await pool.query('SELECT * FROM bands WHERE id = ?', [result.insertId]);
    res.status(201).json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Gagal menambahkan band' });
  }
});

router.put('/bands/:id', async (req, res) => {
  const { id } = req.params;
  const { name, genre, description, image_url } = req.body;
  if (!name || !name.trim()) {
    return res.status(400).json({ error: 'Nama band wajib diisi' });
  }
  try {
    await pool.query(
      'UPDATE bands SET name = ?, genre = ?, description = ?, image_url = ? WHERE id = ?',
      [name.trim(), genre || '', description || '', image_url || '', id]
    );
    const [rows] = await pool.query('SELECT * FROM bands WHERE id = ?', [id]);
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Band tidak ditemukan' });
    }
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Gagal memperbarui band' });
  }
});

router.delete('/bands/:id', async (req, res) => {
  const { id } = req.params;
  try {
    await pool.query('DELETE FROM bands WHERE id = ?', [id]);
    res.json({ message: 'Band berhasil dihapus' });
  } catch (err) {
    res.status(500).json({ error: 'Gagal menghapus band' });
  }
});

router.get('/', async (req, res) => {
  const { band_id, search, sleeve_type, sort } = req.query;
  let sql = `
    SELECT p.*, b.name AS band_name, b.genre AS band_genre
    FROM products p
    JOIN bands b ON p.band_id = b.id
    WHERE 1=1
  `;
  const params = [];

  if (band_id) {
    sql += ' AND p.band_id = ?';
    params.push(band_id);
  }
  if (search) {
    sql += ' AND (p.name LIKE ? OR b.name LIKE ? OR p.description LIKE ?)';
    params.push(`%${search}%`, `%${search}%`, `%${search}%`);
  }
  if (sleeve_type && sleeve_type !== 'All') {
    const lower = sleeve_type.toLowerCase();
    if (lower.includes('short')) {
      sql += " AND LOWER(p.sleeve_type) LIKE '%short%'";
    } else if (lower.includes('long')) {
      sql += " AND LOWER(p.sleeve_type) LIKE '%long%'";
    } else {
      sql += ' AND LOWER(p.sleeve_type) = ?';
      params.push(lower);
    }
  }

  if (sort === 'price_asc') {
    sql += ' ORDER BY p.price ASC';
  } else if (sort === 'price_desc') {
    sql += ' ORDER BY p.price DESC';
  } else {
    sql += ' ORDER BY p.id DESC';
  }

  try {
    const [rows] = await pool.query(sql, params);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: 'Gagal mengambil daftar produk' });
  }
});

router.post('/', async (req, res) => {
  const { band_id, name, price, stock, sleeve_type, sizes, colors, image_url, description } = req.body;
  if (!name || price == null) {
    return res.status(400).json({ error: 'Nama produk dan harga wajib diisi' });
  }
  try {
    const [result] = await pool.query(
      `INSERT INTO products (band_id, name, price, stock, sleeve_type, sizes, colors, image_url, description)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        band_id || 1,
        name,
        price,
        stock ?? 10,
        sleeve_type || 'Short',
        sizes || 'S, M, L, XL',
        colors || 'Hitam, Putih',
        image_url || '',
        description || '',
      ]
    );
    const [rows] = await pool.query(
      'SELECT p.*, b.name AS band_name FROM products p JOIN bands b ON p.band_id = b.id WHERE p.id = ?',
      [result.insertId]
    );
    res.status(201).json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Gagal menambahkan produk' });
  }
});

router.put('/:id', async (req, res) => {
  const { id } = req.params;
  const { band_id, name, price, stock, sleeve_type, sizes, colors, image_url, description } = req.body;
  try {
    await pool.query(
      `UPDATE products
       SET band_id = ?, name = ?, price = ?, stock = ?, sleeve_type = ?, sizes = ?, colors = ?, image_url = ?, description = ?
       WHERE id = ?`,
      [
        band_id || 1,
        name,
        price,
        stock ?? 0,
        sleeve_type || 'Short',
        sizes || 'S, M, L, XL',
        colors || 'Hitam, Putih',
        image_url || '',
        description || '',
        id,
      ]
    );
    const [rows] = await pool.query(
      'SELECT p.*, b.name AS band_name FROM products p JOIN bands b ON p.band_id = b.id WHERE p.id = ?',
      [id]
    );
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Gagal memperbarui produk' });
  }
});

router.delete('/:id', async (req, res) => {
  const { id } = req.params;
  try {
    await pool.query('DELETE FROM products WHERE id = ?', [id]);
    res.json({ message: 'Produk berhasil dihapus' });
  } catch (err) {
    res.status(500).json({ error: 'Gagal menghapus produk' });
  }
});

module.exports = router;
