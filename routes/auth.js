const express = require('express');
const bcrypt = require('bcryptjs');
const pool = require('../db');
const { gecerliEmailMi } = require('../middleware/validasyon');

const router = express.Router();

// 1. Kullanıcı Kayıt Rotası - POST /api/auth/register
router.post('/register', async (req, res) => {
  const { full_name, email, password } = req.body || {};

  if (!full_name || !email || !password) {
    return res.status(400).json({ hata: 'Tüm alanların doldurulması zorunludur.' });
  }

  const temizAd = String(full_name).trim();
  const temizEmail = String(email).trim().toLowerCase();

  if (temizAd.length < 2 || temizAd.length > 100) {
    return res.status(400).json({ hata: 'Ad soyad 2 ile 100 karakter arasında olmalıdır.' });
  }
  if (!gecerliEmailMi(temizEmail)) {
    return res.status(400).json({ hata: 'Geçerli bir e-posta adresi giriniz.' });
  }
  if (typeof password !== 'string' || password.length < 6 || password.length > 72) {
    return res.status(400).json({ hata: 'Şifre 6 ile 72 karakter arasında olmalıdır.' });
  }

  try {
    // E-posta daha önce kayıtlı mı kontrol et
    const existingUser = await pool.query('SELECT id FROM users WHERE email = $1', [temizEmail]);
    if (existingUser.rows.length > 0) {
      return res.status(409).json({ hata: 'Bu e-posta adresi zaten kayıtlı.' });
    }

    // Şifreyi bcrypt ile hashle; düz şifre veritabanına asla yazılmaz
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    // Yeni kullanıcı her zaman 'ogrenci' rolüyle oluşturulur
    const newUser = await pool.query(
      'INSERT INTO users (full_name, email, password_hash) VALUES ($1, $2, $3) RETURNING id, full_name, email, role',
      [temizAd, temizEmail, passwordHash]
    );

    res.status(201).json({
      mesaj: 'Kayıt başarıyla tamamlandı.',
      user: newUser.rows[0]
    });
  } catch (err) {
    console.error('Kayıt hatası:', err.message);
    res.status(500).json({ hata: 'Sunucu hatası oluştu.' });
  }
});

// 2. Kullanıcı Giriş Rotası - POST /api/auth/login
router.post('/login', async (req, res) => {
  const { email, password } = req.body || {};

  if (!email || !password) {
    return res.status(400).json({ hata: 'E-posta ve şifre gereklidir.' });
  }

  try {
    const result = await pool.query('SELECT * FROM users WHERE email = $1', [
      String(email).trim().toLowerCase()
    ]);
    if (result.rows.length === 0) {
      return res.status(401).json({ hata: 'E-posta veya şifre hatalı.' });
    }

    const user = result.rows[0];
    const isMatch = await bcrypt.compare(String(password), user.password_hash);

    if (!isMatch) {
      return res.status(401).json({ hata: 'E-posta veya şifre hatalı.' });
    }

    // Oturum sabitleme (session fixation) saldırısına karşı yeni oturum kimliği üret
    req.session.regenerate((err) => {
      if (err) {
        return res.status(500).json({ hata: 'Oturum başlatılamadı.' });
      }

      req.session.user = {
        id: user.id,
        full_name: user.full_name,
        email: user.email,
        role: user.role
      };

      res.status(200).json({
        mesaj: 'Giriş başarılı.',
        user: req.session.user
      });
    });
  } catch (err) {
    console.error('Giriş hatası:', err.message);
    res.status(500).json({ hata: 'Sunucu hatası oluştu.' });
  }
});

// 3. Çıkış Yapma Rotası - POST /api/auth/logout
router.post('/logout', (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      return res.status(500).json({ hata: 'Çıkış yapılırken hata oluştu.' });
    }
    res.clearCookie('connect.sid');
    res.status(204).send();
  });
});

// 4. Mevcut Oturum Bilgisini Getirme Rotası - GET /api/auth/me
router.get('/me', (req, res) => {
  if (!req.session.user) {
    return res.status(401).json({ hata: 'Oturum açılmamış.' });
  }
  res.status(200).json({ user: req.session.user });
});

module.exports = router;
