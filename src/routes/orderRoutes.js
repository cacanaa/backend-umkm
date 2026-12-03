const express = require('express');
const router = express.Router();
const pool = require('../config/db');

async function fetchOrders(userId) {
  let sql = `
    SELECT o.*, u.name AS customer_name, u.email AS customer_email
    FROM orders o
    JOIN users u ON o.user_id = u.id
  `;
  const params = [];

  if (userId) {
    sql += ' WHERE o.user_id = ?';
    params.push(userId);
  }
  sql += ' ORDER BY o.id DESC';

  const [orders] = await pool.query(sql, params);
  for (const order of orders) {
    const [items] = await pool.query('SELECT * FROM order_items WHERE order_id = ?', [order.id]);
    order.items = items;
  }
  return orders;
}

router.get('/', async (req, res) => {
  try {
    const orders = await fetchOrders(req.query.user_id);
    res.json(orders);
  } catch (err) {
    res.status(500).json({ error: 'Gagal mengambil data pesanan' });
  }
});

router.get('/user/:userId', async (req, res) => {
  try {
    const orders = await fetchOrders(req.params.userId);
    res.json(orders);
  } catch (err) {
    res.status(500).json({ error: 'Gagal mengambil data pesanan user' });
  }
});

router.post('/checkout', async (req, res) => {
  const { user_id, shipping_address, payment_method } = req.body;
  if (!user_id || !shipping_address) {
    return res.status(400).json({ error: 'user_id dan alamat pengiriman wajib diisi' });
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [cartItems] = await conn.query(
      `SELECT c.*, p.name AS product_name, p.price, p.stock, p.image_url
       FROM carts c
       JOIN products p ON c.product_id = p.id
       WHERE c.user_id = ?`,
      [user_id]
    );

    if (cartItems.length === 0) {
      await conn.rollback();
      return res.status(400).json({ error: 'Keranjang masih kosong' });
    }

    let totalPrice = 0;
    for (const item of cartItems) {
      totalPrice += Number(item.price) * Number(item.quantity);
    }

    const [orderResult] = await conn.query(
      `INSERT INTO orders (user_id, total_price, shipping_address, payment_method, status)
       VALUES (?, ?, ?, ?, 'Diproses')`,
      [user_id, totalPrice, shipping_address, payment_method || 'Transfer Bank']
    );

    const orderId = orderResult.insertId;

    for (const item of cartItems) {
      await conn.query(
        `INSERT INTO order_items (order_id, product_id, product_name, price, quantity, selected_size, selected_color, image_url)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          orderId,
          item.product_id,
          item.product_name,
          item.price,
          item.quantity,
          item.selected_size,
          item.selected_color,
          item.image_url || '',
        ]
      );

      await conn.query(
        'UPDATE products SET stock = GREATEST(stock - ?, 0) WHERE id = ?',
        [item.quantity, item.product_id]
      );
    }

    await conn.query('DELETE FROM carts WHERE user_id = ?', [user_id]);
    await conn.commit();

    const [createdOrder] = await pool.query('SELECT * FROM orders WHERE id = ?', [orderId]);
    const [items] = await pool.query('SELECT * FROM order_items WHERE order_id = ?', [orderId]);
    res.status(201).json({ ...createdOrder[0], items });
  } catch (err) {
    await conn.rollback();
    res.status(500).json({ error: 'Gagal memproses checkout' });
  } finally {
    conn.release();
  }
});

router.put('/:id/status', async (req, res) => {
  const { id } = req.params;
  const { status } = req.body;
  const allowed = ['Pending', 'Diproses', 'Selesai'];
  if (!allowed.includes(status)) {
    return res.status(400).json({ error: 'Status tidak valid' });
  }
  try {
    await pool.query('UPDATE orders SET status = ? WHERE id = ?', [status, id]);
    const [rows] = await pool.query('SELECT * FROM orders WHERE id = ?', [id]);
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Gagal memperbarui status pesanan' });
  }
});

module.exports = router;
