const express = require('express');
const router = express.Router();
const pool = require('../db');

// Genel istatistikler ve raporlama özeti - GET /api/istatistikler
router.get('/', async (req, res) => {
  try {
    const [ozetSonuc, enIyilerSonuc, kategoriSonuc, sonYorumlarSonuc] = await Promise.all([
      pool.query(`
        SELECT
          (SELECT COUNT(*)::int FROM menuler) AS toplam_menu,
          (SELECT COUNT(*)::int FROM yemekler) AS toplam_yemek,
          (SELECT COUNT(*)::int FROM puanlar) AS toplam_degerlendirme,
          (SELECT COUNT(*)::int FROM users WHERE role = 'ogrenci') AS toplam_ogrenci,
          (SELECT COALESCE(ROUND(AVG(puan), 2), 0) FROM puanlar) AS genel_ortalama_puan
      `),
      pool.query(`
        SELECT
          y.id,
          y.ad,
          y.kategori,
          y.kalori,
          ROUND(AVG(p.puan), 2) AS ortalama_puan,
          COUNT(p.id)::int AS puan_sayisi
        FROM yemekler y
        JOIN puanlar p ON p.yemek_id = y.id
        GROUP BY y.id
        ORDER BY ortalama_puan DESC, puan_sayisi DESC
        LIMIT 5
      `),
      pool.query(`
        SELECT
          COALESCE(y.kategori, 'Diğer') AS kategori,
          COUNT(DISTINCT y.id)::int AS yemek_sayisi,
          COALESCE(ROUND(AVG(p.puan), 2), 0) AS ortalama_puan
        FROM yemekler y
        LEFT JOIN puanlar p ON p.yemek_id = y.id
        GROUP BY y.kategori
        ORDER BY ortalama_puan DESC
      `),
      pool.query(`
        SELECT
          p.id,
          p.puan,
          p.yorum,
          p.olusturulma_tarihi,
          k.full_name AS kullanici_adi,
          y.ad AS yemek_adi
        FROM puanlar p
        JOIN users k ON k.id = p.kullanici_id
        JOIN yemekler y ON y.id = p.yemek_id
        ORDER BY p.olusturulma_tarihi DESC
        LIMIT 5
      `)
    ]);

    res.status(200).json({
      ozet: ozetSonuc.rows[0],
      enYuksekPuanliYemekler: enIyilerSonuc.rows,
      kategoriIstatistikleri: kategoriSonuc.rows,
      sonDegerlendirmeler: sonYorumlarSonuc.rows
    });
  } catch (err) {
    console.error('İstatistik getirme hatası:', err);
    res.status(500).json({ hata: 'İstatistikler hesaplanırken sunucu hatası oluştu.' });
  }
});

module.exports = router;