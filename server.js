const express = require('express');
const session = require('express-session');
require('dotenv').config();
const pool = require('./db');
const authRoutes = require('./routes/auth');

const app = express();
const PORT = process.env.PORT || 3000;

// Tarayıcıdan gelen JSON ve form verilerini okuyabilmek için ara yazılımlar
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Kullanıcı oturum yönetimi ayarları
app.use(session({
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: { maxAge: 1000 * 60 * 60 * 24 } // 24 saat geçerli oturum
}));

// API Rotaları
app.use('/api/auth', authRoutes);

// Sunucu ve PostgreSQL bağlantı durumu kontrol rotası
app.get('/api/health', async (req, res) => {
  try {
    const result = await pool.query('SELECT NOW()');
    res.json({
      status: 'aktif',
      message: 'Kampüs Yemekhane sunucusu ve veritabanı çalışıyor.',
      serverTime: result.rows[0].now
    });
  } catch (err) {
    console.error('Veritabanı bağlantı hatası:', err.message);
    res.status(500).json({ status: 'hata', error: 'Veritabanına bağlanılamadı.' });
  }
});

// Sunucuyu başlat
app.listen(PORT, () => {
  console.log(`Sunucu http://localhost:${PORT} adresinde çalışıyor...`);
});