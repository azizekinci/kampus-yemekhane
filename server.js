require('dotenv').config({ quiet: true });
const http = require('http');
const express = require('express');
const cors = require('cors');
const session = require('express-session');
const { Server } = require('socket.io');

const authRoutes = require('./routes/auth');
const menuRoutes = require('./routes/menu');
const degerlendirmeRoutes = require('./routes/degerlendirme');
const istatistikRoutes = require('./routes/istatistik');
const { rotaBulunamadi, genelHataYakalayici } = require('./middleware/errorMiddleware');

const app = express();
const server = http.createServer(app);
const PORT = process.env.PORT || 3000;
const IZINLI_ORIGINLER = ['http://localhost:5173', 'http://127.0.0.1:5173'];

if (!process.env.SESSION_SECRET && process.env.NODE_ENV !== 'test') {
  console.warn('UYARI: SESSION_SECRET .env dosyasında tanımlı değil!');
}

const io = new Server(server, {
  cors: {
    origin: IZINLI_ORIGINLER,
    credentials: true
  }
});

app.set('io', io);

io.on('connection', (socket) => {
  console.log(`Yeni istemci bağlandı: ${socket.id}`);

  socket.on('disconnect', () => {
    console.log(`İstemci ayrıldı: ${socket.id}`);
  });
});

app.use(cors({
  origin: IZINLI_ORIGINLER,
  credentials: true
}));
app.use(express.json({ limit: '100kb' }));
app.use(express.urlencoded({ extended: true }));

app.use(session({
  secret: process.env.SESSION_SECRET || 'yalnizca-gelistirme-icin-varsayilan',
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    secure: false, // HTTPS ile yayına alınırsa true yapılmalı
    sameSite: 'lax',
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
  server.listen(PORT, () => {
    console.log(`Sunucu ve Socket.io ${PORT} portunda çalışıyor...`);
  });
}

module.exports = app;