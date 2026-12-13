require('dotenv').config();
const express = require('express');
const cors = require('cors');
const session = require('express-session');

const authRoutes = require('./routes/auth');
const menuRoutes = require('./routes/menu');
const degerlendirmeRoutes = require('./routes/degerlendirme');
const istatistikRoutes = require('./routes/istatistik');
const { rotaBulunamadi, genelHataYakalayici } = require('./middleware/errorMiddleware');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors({
  origin: 'http://localhost:3000',
  credentials: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(session({
  secret: process.env.SESSION_SECRET || 'kampus-yemekhane-gizli-anahtar',
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    secure: false,
    maxAge: 24 * 60 * 60 * 1000
  }
}));

// Sağlık kontrolü
app.get('/api/saglik', (req, res) => {
  res.status(200).json({ durum: 'ok', mesaj: 'Kampüs Yemekhane API çalışıyor' });
});

// Rotalar
app.use('/api/auth', authRoutes);
app.use('/api/menuler', menuRoutes);
app.use('/api/degerlendirmeler', degerlendirmeRoutes);
app.use('/api/istatistikler', istatistikRoutes);

// Hata yakalama ara katmanları
app.use(rotaBulunamadi);
app.use(genelHataYakalayici);

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Sunucu ${PORT} portunda çalışıyor...`);
  });
}

module.exports = app;