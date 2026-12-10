const express = require('express');
const bcrypt = require('bcryptjs');
const pool = require('../db');

const router = express.Router();

// 1. Kullanıcı Kayıt Rotası
router.post('/register', async (req, res) => {
  const { full_name, email, password } = req.body;

  if (!full_name || !email || !password) {
    return res.status(400).json({ error: 'Tüm alanların doldurulması zorunludur.' });
  }

  try {
    // E-posta daha önce kayıtlı mı kontrol et
    const existingUser = await pool.query('SELECT id FROM users WHERE email = $1', [email]);
    if (existingUser.rows.length > 0) {
      return res.status(409).json({ error: 'Bu e-posta adresi zaten kayıtlı.' });
    }

    // Şifreyi hashle (güvenli hale getir)
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    // Yeni öğrenciyi veritabanına ekle
    const newUser = await pool.query(
      'INSERT INTO users (full_name, email, password_hash) VALUES ($1, $2, $3) RETURNING id, full_name, email, role',
      [full_name, email, passwordHash]
    );

    res.status(201).json({
      message: 'Kayıt başarıyla tamamlandı.',
      user: newUser.rows[0]
    });
  } catch (err) {
    console.error('Kayıt hatası:', err.message);
    res.status(500).json({ error: 'Sunucu hatası oluştu.' });
  }
});

// 2. Kullanıcı Giriş Rotası
router.post('/login', async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: 'E-posta ve şifre gereklidir.' });
  }

  try {
    const result = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
    if (result.rows.length === 0) {
      return res.status(401).json({ error: 'E-posta veya şifre hatalı.' });
    }

    const user = result.rows[0];
    const isMatch = await bcrypt.compare(password, user.password_hash);

    if (!isMatch) {
      return res.status(401).json({ error: 'E-posta veya şifre hatalı.' });
    }

    // Oturum bilgisini kaydet
    req.session.user = {
      id: user.id,
      full_name: user.full_name,
      email: user.email,
      role: user.role
    };

    res.json({
      message: 'Giriş başarılı.',
      user: req.session.user
    });
  } catch (err) {
    console.error('Giriş hatası:', err.message);
    res.status(500).json({ error: 'Sunucu hatası oluştu.' });
  }
});

// 3. Çıkış Yapma Rotası
router.post('/logout', (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      return res.status(500).json({ error: 'Çıkış yapılırken hata oluştu.' });
    }
    res.json({ message: 'Başarıyla çıkış yapıldı.' });
  });
});

// 4. Mevcut Oturum Bilgisini Getirme Rotası
router.get('/me', (req, res) => {
  if (!req.session.user) {
    return res.status(401).json({ error: 'Oturum açılmamış.' });
  }
  res.json({ user: req.session.user });
});

module.exports = router;