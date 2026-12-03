require('dotenv').config();
const express = require('express');
const cors = require('cors');
const multer = require('multer');
const pool = require('./config/db');
const { uploadImage, isCloudinaryConfigured } = require('./config/cloudinary');

const authRoutes = require('./routes/authRoutes');
const productRoutes = require('./routes/productRoutes');
const cartRoutes = require('./routes/cartRoutes');
const orderRoutes = require('./routes/orderRoutes');

const app = express();
const PORT = process.env.PORT || 5000;

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
});

app.use(cors());
app.use(express.json({ limit: '10mb' }));

app.get('/', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({
      message: 'API Mercaa & MySQL (db_mercaa) jalan!',
      cloudinary_configured: isCloudinaryConfigured,
    });
  } catch (err) {
    res.status(500).json({ error: 'Gagal terhubung ke database' });
  }
});

app.post('/api/upload', upload.single('image'), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'File gambar tidak ditemukan' });
  }
  try {
    const folder = (req.body && req.body.folder) || 'mercaa/uploads';
    const result = await uploadImage(req.file, folder);
    return res.status(201).json(result);
  } catch (err) {
    const status = err.statusCode || 500;
    const message = status === 400 ? err.message : 'Gagal mengupload gambar ke Cloudinary';
    return res.status(status).json({ error: message });
  }
});

app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/orders', orderRoutes);

app.use((err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    return res.status(400).json({ error: err.message });
  }
  const status = err.statusCode || 500;
  return res.status(status).json({ error: status === 400 ? err.message : 'Terjadi kesalahan pada server' });
});

if (!process.env.VERCEL) {
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server jalan di http://localhost:${PORT} (Cloudinary configured: ${isCloudinaryConfigured})`);
  });
}

module.exports = app;