const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const multer = require('multer');
const pool = require('../config/db');
const { uploadImage } = require('../config/cloudinary');

const JWT_SECRET = process.env.JWT_SECRET || 'mercaa_secret_key';
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
});

const USER_PUBLIC_COLS = 'id, name, email, role, avatar_url, phone, address, created_at';

router.post('/register', async (req, res) => {
  const { name, email, password, role, avatar_url, phone, address } = req.body;
  if (!name || !email || !password) {
    return res.status(400).json({ error: 'Nama, email, dan password wajib diisi' });
  }
  try {
    const [existing] = await pool.query('SELECT id FROM users WHERE email = ?', [email]);
    if (existing.length > 0) {
      return res.status(400).json({ error: 'Email sudah terdaftar' });
    }
    const userRole = role === 'admin' ? 'admin' : 'customer';
    const defaultAvatar =
      avatar_url ||
      (userRole === 'admin'
        ? 'https://res.cloudinary.com/demo/image/upload/samples/people/smiling-man.jpg'
        : 'https://res.cloudinary.com/demo/image/upload/samples/people/boy-snow-hoodie.jpg');

    const [result] = await pool.query(
      'INSERT INTO users (name, email, password, role, avatar_url, phone, address) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [name, email, password, userRole, defaultAvatar, phone || '', address || '']
    );
    const [rows] = await pool.query(
      `SELECT ${USER_PUBLIC_COLS} FROM users WHERE id = ?`,
      [result.insertId]
    );
    const user = rows[0];
    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role },
      JWT_SECRET,
      { expiresIn: '7d' }
    );
    res.status(201).json({ token, user });
  } catch (err) {
    res.status(500).json({ error: 'Gagal mendaftarkan akun' });
  }
});

router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: 'Email dan password wajib diisi' });
  }
  try {
    const [rows] = await pool.query(
      `SELECT ${USER_PUBLIC_COLS} FROM users WHERE email = ? AND password = ?`,
      [email, password]
    );
    if (rows.length === 0) {
      return res.status(401).json({ error: 'Email atau password salah' });
    }
    const user = rows[0];
    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role },
      JWT_SECRET,
      { expiresIn: '7d' }
    );
    res.json({ token, user });
  } catch (err) {
    res.status(500).json({ error: 'Gagal memproses login' });
  }
});

router.get('/profile/:id', async (req, res) => {
  const { id } = req.params;
  try {
    const [rows] = await pool.query(`SELECT ${USER_PUBLIC_COLS} FROM users WHERE id = ?`, [id]);
    if (rows.length === 0) {
      return res.status(404).json({ error: 'User tidak ditemukan' });
    }
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Gagal mengambil profil' });
  }
});

router.put('/profile/:id', async (req, res) => {
  const { id } = req.params;
  const { name, email, password, avatar_url, phone, address, role } = req.body;
  try {
    const [existingRows] = await pool.query('SELECT * FROM users WHERE id = ?', [id]);
    if (existingRows.length === 0) {
      return res.status(404).json({ error: 'User tidak ditemukan' });
    }
    const current = existingRows[0];

    const nextEmail = email !== undefined && email.trim() !== '' ? email.trim() : current.email;
    if (nextEmail !== current.email) {
      const [dup] = await pool.query('SELECT id FROM users WHERE email = ? AND id != ?', [nextEmail, id]);
      if (dup.length > 0) {
        return res.status(400).json({ error: 'Email sudah digunakan akun lain' });
      }
    }

    const nextName = name !== undefined && name.trim() !== '' ? name.trim() : current.name;
    const nextPassword = password !== undefined && password.trim() !== '' ? password.trim() : current.password;
    const nextAvatar = avatar_url !== undefined ? avatar_url : current.avatar_url;
    const nextPhone = phone !== undefined ? phone : current.phone;
    const nextAddress = address !== undefined ? address : current.address;
    const nextRole = role === 'admin' || role === 'customer' ? role : current.role;

    await pool.query(
      'UPDATE users SET name = ?, email = ?, password = ?, role = ?, avatar_url = ?, phone = ?, address = ? WHERE id = ?',
      [nextName, nextEmail, nextPassword, nextRole, nextAvatar, nextPhone, nextAddress, id]
    );

    const [updated] = await pool.query(`SELECT ${USER_PUBLIC_COLS} FROM users WHERE id = ?`, [id]);
    res.json({ message: 'Profil berhasil diperbarui', user: updated[0] });
  } catch (err) {
    res.status(500).json({ error: 'Gagal memperbarui profil' });
  }
});

router.post('/profile/:id/avatar', upload.single('image'), async (req, res) => {
  const { id } = req.params;
  if (!req.file) {
    return res.status(400).json({ error: 'File foto profil wajib dipilih' });
  }
  try {
    const [existing] = await pool.query('SELECT id FROM users WHERE id = ?', [id]);
    if (existing.length === 0) {
      return res.status(404).json({ error: 'User tidak ditemukan' });
    }
    const uploaded = await uploadImage(req.file, 'mercaa/profiles');
    await pool.query('UPDATE users SET avatar_url = ? WHERE id = ?', [uploaded.image_url, id]);
    const [rows] = await pool.query(`SELECT ${USER_PUBLIC_COLS} FROM users WHERE id = ?`, [id]);
    res.json({
      message: 'Foto profil berhasil diperbarui',
      image_url: uploaded.image_url,
      provider: uploaded.provider,
      user: rows[0],
    });
  } catch (err) {
    const status = err.statusCode || 500;
    res.status(status).json({ error: status === 400 ? err.message : 'Gagal mengupload foto profil ke Cloudinary' });
  }
});

router.get('/users', async (req, res) => {
  try {
    const [rows] = await pool.query(`SELECT ${USER_PUBLIC_COLS} FROM users ORDER BY id DESC`);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: 'Gagal mengambil daftar user' });
  }
});

router.delete('/users/:id', async (req, res) => {
  const { id } = req.params;
  try {
    await pool.query('DELETE FROM users WHERE id = ?', [id]);
    res.json({ message: 'User berhasil dihapus' });
  } catch (err) {
    res.status(500).json({ error: 'Gagal menghapus user' });
  }
});

module.exports = router;
