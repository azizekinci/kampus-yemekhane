const express = require('express');
const router = express.Router();
const pool = require('../db');
const { yoneticiGerekli, zorunluAlanKontrol } = require('../middleware/authMiddleware');
const { gecerliTarihMi, gecerliOgunMu, yemekListesiniDogrula } = require('../middleware/validasyon');

// 1. Uç Nokta: Menüleri listeleme (Arama, Tarih/Öğün Filtreleme ve Sayfalama) - GET /api/menuler
router.get('/', async (req, res) => {
  try {
    const { arama = '', tarih = '', ogun = '', sayfa = 1, limit = 6 } = req.query;

    const sayfaNo = Math.max(1, parseInt(sayfa, 10) || 1);
    const sayfaLimiti = Math.min(50, Math.max(1, parseInt(limit, 10) || 6));
    const offset = (sayfaNo - 1) * sayfaLimiti;

    const kosullar = [];
    const parametreler = [];
    let paramIndex = 1;

    if (tarih.trim() !== '' && !gecerliTarihMi(tarih)) {
      return res.status(400).json({ hata: 'Tarih filtresi YYYY-MM-DD biçiminde olmalıdır.' });
    }

    if (tarih.trim() !== '') {
      kosullar.push(`m.tarih = $${paramIndex}`);
      parametreler.push(tarih.trim());
      paramIndex++;
    }

    if (ogun.trim() !== '') {
      kosullar.push(`LOWER(m.ogun) = LOWER($${paramIndex})`);
      parametreler.push(ogun.trim());
      paramIndex++;
    }

    if (arama.trim() !== '') {
      kosullar.push(`EXISTS (
        SELECT 1 FROM yemekler y2
        WHERE y2.menu_id = m.id
        AND (LOWER(y2.ad) LIKE LOWER($${paramIndex}) OR LOWER(y2.kategori) LIKE LOWER($${paramIndex}))
      )`);
      parametreler.push(`%${arama.trim()}%`);
      paramIndex++;
    }

    const whereClause = kosullar.length > 0 ? `WHERE ${kosullar.join(' AND ')}` : '';

    const sayimSorgusu = `SELECT COUNT(*) AS toplam FROM menuler m ${whereClause}`;
    const sayimSonuc = await pool.query(sayimSorgusu, parametreler);
    const toplamKayit = parseInt(sayimSonuc.rows[0].toplam, 10);
    const toplamSayfa = Math.max(1, Math.ceil(toplamKayit / sayfaLimiti));

    const listeSorgusu = `
      SELECT 
        m.id,
        m.tarih,
        m.ogun,
        m.olusturulma_tarihi,
        COALESCE(
          JSON_AGG(
            JSON_BUILD_OBJECT(
              'id', y.id,
              'ad', y.ad,
              'kategori', y.kategori,
              'kalori', y.kalori,
              'ortalama_puan', COALESCE(p_ozet.ort_puan, 0),
              'puan_sayisi', COALESCE(p_ozet.puan_sayisi, 0)
            )
            ORDER BY y.id
          ) FILTER (WHERE y.id IS NOT NULL),
          '[]'
        ) AS yemekler
      FROM menuler m
      LEFT JOIN yemekler y ON y.menu_id = m.id
      LEFT JOIN (
        SELECT yemek_id, ROUND(AVG(puan), 1) AS ort_puan, COUNT(*) AS puan_sayisi
        FROM puanlar
        GROUP BY yemek_id
      ) p_ozet ON p_ozet.yemek_id = y.id
      ${whereClause}
      GROUP BY m.id
      ORDER BY m.tarih DESC, m.id DESC
      LIMIT $${paramIndex} OFFSET $${paramIndex + 1}
    `;

    const listeParametreler = [...parametreler, sayfaLimiti, offset];
    const listeSonuc = await pool.query(listeSorgusu, listeParametreler);

    res.status(200).json({
      veriler: listeSonuc.rows,
      sayfalama: {
        mevcutSayfa: sayfaNo,
        toplamSayfa,
        toplamKayit,
        limit: sayfaLimiti
      }
    });
  } catch (err) {
    console.error('Menü listeleme hatası:', err);
    res.status(500).json({ hata: 'Menüler listelenirken sunucu hatası oluştu.' });
  }
});

// 2. Uç Nokta: Tek bir menünün detayını ve yemeklerini getirme - GET /api/menuler/:id
router.get('/:id', async (req, res) => {
  try {
    const menuId = parseInt(req.params.id, 10);
    if (isNaN(menuId)) {
      return res.status(400).json({ hata: 'Geçersiz menü ID formatı.' });
    }

    const menuSonuc = await pool.query('SELECT * FROM menuler WHERE id = $1', [menuId]);
    if (menuSonuc.rows.length === 0) {
      return res.status(404).json({ hata: 'Menü bulunamadı.' });
    }

    const yemeklerSonuc = await pool.query(
      `SELECT 
        y.*,
        COALESCE(ROUND(AVG(p.puan), 1), 0) AS ortalama_puan,
        COUNT(p.id)::int AS puan_sayisi
      FROM yemekler y
      LEFT JOIN puanlar p ON p.yemek_id = y.id
      WHERE y.menu_id = $1
      GROUP BY y.id
      ORDER BY y.id ASC`,
      [menuId]
    );

    res.status(200).json({
      ...menuSonuc.rows[0],
      yemekler: yemeklerSonuc.rows
    });
  } catch (err) {
    console.error('Menü detay hatası:', err);
    res.status(500).json({ hata: 'Menü detayı getirilirken sunucu hatası oluştu.' });
  }
});

// Menü + yemek alanlarını ortak şekilde doğrulayan yardımcı
const menuGirdisiniDogrula = (body) => {
  const { tarih, ogun, yemekler } = body;
  if (!gecerliTarihMi(tarih)) {
    return { hata: 'Tarih YYYY-MM-DD biçiminde geçerli bir tarih olmalıdır.' };
  }
  if (!gecerliOgunMu(ogun)) {
    return { hata: 'Öğün alanı yalnızca sabah, ogle veya aksam olabilir.' };
  }
  const yemekSonuc = yemekListesiniDogrula(yemekler);
  if (yemekSonuc.hata) {
    return { hata: yemekSonuc.hata };
  }
  return {
    tarih: tarih.trim(),
    ogun: String(ogun).trim().toLowerCase(),
    yemekler: yemekSonuc.yemekler
  };
};

// 3. Uç Nokta: Yeni menü ve yemekleri oluşturma (Sadece Yönetici) - POST /api/menuler
router.post('/', yoneticiGerekli, zorunluAlanKontrol(['tarih', 'ogun']), async (req, res) => {
  const girdi = menuGirdisiniDogrula(req.body);
  if (girdi.hata) {
    return res.status(400).json({ hata: girdi.hata });
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const menuEkle = await client.query(
      'INSERT INTO menuler (tarih, ogun) VALUES ($1, $2) RETURNING *',
      [girdi.tarih, girdi.ogun]
    );
    const yeniMenu = menuEkle.rows[0];

    const eklenenYemekler = [];
    for (const yemek of girdi.yemekler) {
      const yemekEkle = await client.query(
        'INSERT INTO yemekler (menu_id, ad, kategori, kalori) VALUES ($1, $2, $3, $4) RETURNING *',
        [yeniMenu.id, yemek.ad, yemek.kategori, yemek.kalori]
      );
      eklenenYemekler.push(yemekEkle.rows[0]);
    }

    await client.query('COMMIT');

    const olusturulanMenu = { ...yeniMenu, yemekler: eklenenYemekler };

    // Bağlı tüm istemcilere gerçek zamanlı yeni menü bildirimi gönder
    const io = req.app.get('io');
    if (io) {
      io.emit('yeni_menu_bildirimi', {
        mesaj: `${girdi.tarih} tarihli ${girdi.ogun} menüsü yayınlandı!`,
        menu: olusturulanMenu
      });
    }

    res.status(201).json({ mesaj: 'Menü başarıyla oluşturuldu.', menu: olusturulanMenu });
  } catch (err) {
    await client.query('ROLLBACK');
    if (err.code === '23505') {
      return res.status(409).json({ hata: 'Bu tarih ve öğün için zaten kayıtlı bir menü mevcut.' });
    }
    console.error('Menü oluşturma hatası:', err);
    res.status(500).json({ hata: 'Menü oluşturulurken sunucu hatası oluştu.' });
  } finally {
    client.release();
  }
});

// 4. Uç Nokta: Mevcut menüyü ve yemeklerini güncelleme (Sadece Yönetici) - PUT /api/menuler/:id
// id'si gönderilen yemekler güncellenir (puanları korunur), id'siz yemekler eklenir,
// listeden çıkarılan yemekler silinir.
router.put('/:id', yoneticiGerekli, zorunluAlanKontrol(['tarih', 'ogun']), async (req, res) => {
  const menuId = parseInt(req.params.id, 10);
  if (isNaN(menuId)) {
    return res.status(400).json({ hata: 'Geçersiz menü ID formatı.' });
  }

  const girdi = menuGirdisiniDogrula(req.body);
  if (girdi.hata) {
    return res.status(400).json({ hata: girdi.hata });
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const menuGuncelle = await client.query(
      'UPDATE menuler SET tarih = $1, ogun = $2 WHERE id = $3 RETURNING *',
      [girdi.tarih, girdi.ogun, menuId]
    );

    if (menuGuncelle.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ hata: 'Güncellenecek menü bulunamadı.' });
    }

    const mevcut = await client.query('SELECT id FROM yemekler WHERE menu_id = $1', [menuId]);
    const mevcutIdler = mevcut.rows.map((r) => r.id);
    const korunanIdler = girdi.yemekler
      .map((y) => y.id)
      .filter((id) => id !== null && mevcutIdler.includes(id));

    // Listeden çıkarılan yemekleri sil
    await client.query(
      'DELETE FROM yemekler WHERE menu_id = $1 AND NOT (id = ANY($2::int[]))',
      [menuId, korunanIdler]
    );

    const guncelYemekler = [];
    for (const yemek of girdi.yemekler) {
      let sonuc;
      if (yemek.id !== null && korunanIdler.includes(yemek.id)) {
        sonuc = await client.query(
          'UPDATE yemekler SET ad = $1, kategori = $2, kalori = $3 WHERE id = $4 AND menu_id = $5 RETURNING *',
          [yemek.ad, yemek.kategori, yemek.kalori, yemek.id, menuId]
        );
      } else {
        sonuc = await client.query(
          'INSERT INTO yemekler (menu_id, ad, kategori, kalori) VALUES ($1, $2, $3, $4) RETURNING *',
          [menuId, yemek.ad, yemek.kategori, yemek.kalori]
        );
      }
      guncelYemekler.push(sonuc.rows[0]);
    }

    await client.query('COMMIT');

    const guncelMenu = { ...menuGuncelle.rows[0], yemekler: guncelYemekler };

    const io = req.app.get('io');
    if (io) {
      io.emit('menu_guncellendi_bildirimi', {
        mesaj: `${girdi.tarih} tarihli ${girdi.ogun} menüsü güncellendi.`,
        menu: guncelMenu
      });
    }

    res.status(200).json({ mesaj: 'Menü başarıyla güncellendi.', menu: guncelMenu });
  } catch (err) {
    await client.query('ROLLBACK');
    if (err.code === '23505') {
      return res.status(409).json({ hata: 'Bu tarih ve öğün için başka bir menü zaten kayıtlı.' });
    }
    console.error('Menü güncelleme hatası:', err);
    res.status(500).json({ hata: 'Menü güncellenirken sunucu hatası oluştu.' });
  } finally {
    client.release();
  }
});

// 5. Uç Nokta: Menüyü silme (Sadece Yönetici) - DELETE /api/menuler/:id
// Başarılı silmede gövdesiz 204 No Content döner.
router.delete('/:id', yoneticiGerekli, async (req, res) => {
  try {
    const menuId = parseInt(req.params.id, 10);
    if (isNaN(menuId)) {
      return res.status(400).json({ hata: 'Geçersiz menü ID formatı.' });
    }

    const silmeSonuc = await pool.query(
      'DELETE FROM menuler WHERE id = $1 RETURNING id, tarih, ogun',
      [menuId]
    );
    if (silmeSonuc.rows.length === 0) {
      return res.status(404).json({ hata: 'Silinecek menü bulunamadı.' });
    }

    const io = req.app.get('io');
    if (io) {
      io.emit('menu_silindi_bildirimi', {
        mesaj: 'Bir menü yayından kaldırıldı.',
        menuId
      });
    }

    res.status(204).send();
  } catch (err) {
    console.error('Menü silme hatası:', err);
    res.status(500).json({ hata: 'Menü silinirken sunucu hatası oluştu.' });
  }
});

module.exports = router;
