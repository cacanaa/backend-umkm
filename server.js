require('dotenv').config();
const express = require('express');
const cors = require('cors');
const multer = require('multer');
const pool = require('./db');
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
app.use('/uploads', express.static('uploads'));

app.get('/', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({
      message: 'API Mercaa & MySQL (db_mercaa) jalan!',
      cloudinary_configured: isCloudinaryConfigured,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/upload', upload.single('image'), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'File gambar tidak ditemukan' });
  }
  try {
    const folder = (req.body && req.body.folder) || 'mercaa/uploads';
    const result = await uploadImage(req.file, folder, req);
    res.status(201).json(result);
  } catch (err) {
    res.status(500).json({ error: err.message || 'Gagal mengupload gambar' });
  }
});

app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/orders', orderRoutes);

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server jalan di http://0.0.0.0:${PORT} (Cloudinary configured: ${isCloudinaryConfigured})`);
});
