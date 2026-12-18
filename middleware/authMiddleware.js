// Oturum kontrolü (401 Unauthorized)
const girisGerekli = (req, res, next) => {
  const aktifKullanici = req.session && (req.session.user || req.session.kullanici);
  if (!aktifKullanici) {
    return res.status(401).json({
      hata: 'Bu işlem için giriş yapmanız gerekmektedir.'
    });
  }
  next();
};

// Rol bazlı yetkilendirme kontrolü (403 Forbidden)
const yoneticiGerekli = (req, res, next) => {
  const aktifKullanici = req.session && (req.session.user || req.session.kullanici);
  if (!aktifKullanici) {
    return res.status(401).json({
      hata: 'Bu işlem için giriş yapmanız gerekmektedir.'
    });
  }

  const rol = aktifKullanici.role || aktifKullanici.rol;
  if (rol !== 'admin' && rol !== 'yonetici') {
    return res.status(403).json({
      hata: 'Bu işlem için yönetici yetkisi gerekmektedir.'
    });
  }

  next();
};

// Sunucu tarafı temel girdi doğrulama yardımcısı (400 Bad Request)
const zorunluAlanKontrol = (alanlar) => {
  return (req, res, next) => {
    const eksikAlanlar = alanlar.filter((alan) => {
      const deger = req.body[alan];
      return deger === undefined || deger === null || String(deger).trim() === '';
    });

    if (eksikAlanlar.length > 0) {
      return res.status(400).json({
        hata: `Eksik veya geçersiz alanlar: ${eksikAlanlar.join(', ')}`
      });
    }

    next();
  };
};

module.exports = {
  girisGerekli,
  yoneticiGerekli,
  zorunluAlanKontrol
};