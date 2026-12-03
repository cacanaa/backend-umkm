const express = require('express');
const router = express.Router();
const pool = require('../config/db');

router.get('/:userId', async (req, res) => {
  const { userId } = req.params;
  try {
    const [rows] = await pool.query(
      `SELECT
         c.id,
         c.user_id,
         c.product_id,
         c.selected_size,
         c.selected_color,
         c.selected_sleeve,
         c.quantity,
         p.name AS product_name,
         p.price,
         p.stock,
         p.image_url,
         b.name AS band_name,
         (p.price * c.quantity) AS subtotal
       FROM carts c
       JOIN products p ON c.product_id = p.id
       JOIN bands b ON p.band_id = b.id
       WHERE c.user_id = ?
       ORDER BY c.id DESC`,
      [userId]
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: 'Gagal mengambil data keranjang' });
  }
});

router.post('/', async (req, res) => {
  const { user_id, product_id, quantity, selected_size, selected_color, selected_sleeve } = req.body;
  const qty = quantity || 1;
  const size = selected_size || 'M';
  const color = selected_color || 'Default';
  const sleeve = selected_sleeve || 'Short';

  if (!user_id || !product_id) {
    return res.status(400).json({ error: 'user_id dan product_id wajib diisi' });
  }

  try {
    const [existing] = await pool.query(
      `SELECT id, quantity FROM carts
       WHERE user_id = ? AND product_id = ? AND selected_size = ? AND selected_color = ? AND selected_sleeve = ?`,
      [user_id, product_id, size, color, sleeve]
    );

    if (existing.length > 0) {
      const newQty = existing[0].quantity + qty;
      await pool.query('UPDATE carts SET quantity = ? WHERE id = ?', [newQty, existing[0].id]);
      const [rows] = await pool.query('SELECT * FROM carts WHERE id = ?', [existing[0].id]);
      return res.json(rows[0]);
    }

    const [result] = await pool.query(
      `INSERT INTO carts (user_id, product_id, selected_size, selected_color, selected_sleeve, quantity)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [user_id, product_id, size, color, sleeve, qty]
    );
    const [rows] = await pool.query('SELECT * FROM carts WHERE id = ?', [result.insertId]);
    res.status(201).json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Gagal menambahkan item ke keranjang' });
  }
});

router.put('/:id', async (req, res) => {
  const { id } = req.params;
  const { quantity } = req.body;
  try {
    if (quantity <= 0) {
      await pool.query('DELETE FROM carts WHERE id = ?', [id]);
      return res.json({ message: 'Item dihapus dari keranjang' });
    }
    await pool.query('UPDATE carts SET quantity = ? WHERE id = ?', [quantity, id]);
    const [rows] = await pool.query('SELECT * FROM carts WHERE id = ?', [id]);
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Gagal memperbarui item keranjang' });
  }
});

router.delete('/:id', async (req, res) => {
  const { id } = req.params;
  try {
    await pool.query('DELETE FROM carts WHERE id = ?', [id]);
    res.json({ message: 'Item dihapus dari keranjang' });
  } catch (err) {
    res.status(500).json({ error: 'Gagal menghapus item keranjang' });
  }
});

module.exports = router;
