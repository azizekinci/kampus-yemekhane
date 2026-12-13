// Bulunamayan (404) rotaları yakalayan ara katman
const rotaBulunamadi = (req, res, next) => {
  res.status(404).json({
    hata: `İstenen uç nokta bulunamadı: ${req.method} ${req.originalUrl}`
  });
};

// Merkezi sunucu hata yakalayıcı ara katman
const genelHataYakalayici = (err, req, res, next) => {
  console.error('Sunucu Hatası:', err);

  const durumKodu = err.statusCode || 500;
  res.status(durumKodu).json({
    hata: err.message || 'Sunucu tarafında beklenmeyen bir hata oluştu.'
  });
};

module.exports = {
  rotaBulunamadi,
  genelHataYakalayici
};