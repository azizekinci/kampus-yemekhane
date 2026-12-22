const express = require('express');
const router = express.Router();
const pool = require('../db');
const { girisGerekli, zorunluAlanKontrol } = require('../middleware/authMiddleware');

// 1. Uç Nokta: Bir yemeğe ait tüm puan ve yorumları listeleme - GET /api/degerlendirmeler/yemek/:yemekId
router.get('/yemek/:yemekId', async (req, res) => {
  try {
    const yemekId = parseInt(req.params.yemekId, 10);
    if (isNaN(yemekId)) {
      return res.status(400).json({ hata: 'Geçersiz yemek ID formatı.' });
    }

    const sonuc = await pool.query(
      `SELECT 
        p.id,
        p.yemek_id,
        p.kullanici_id,
        k.full_name AS kullanici_adi,
        p.puan,
        p.yorum,
        p.olusturulma_tarihi
      FROM puanlar p
      JOIN users k ON k.id = p.kullanici_id
      WHERE p.yemek_id = $1
      ORDER BY p.olusturulma_tarihi DESC`,
      [yemekId]
    );

    res.status(200).json({
      toplam: sonuc.rows.length,
      degerlendirmeler: sonuc.rows
    });
  } catch (err) {
    console.error('Değerlendirme listeleme hatası:', err);
    res.status(500).json({ hata: 'Değerlendirmeler getirilirken sunucu hatası oluştu.' });
  }
});

// 2. Uç Nokta: Yemeğe puan ve yorum ekleme / güncelleme (Giriş yapmış kullanıcı) - POST /api/degerlendirmeler
router.post('/', girisGerekli, zorunluAlanKontrol(['yemek_id', 'puan']), async (req, res) => {
  try {
    const kullanici = req.session.user;
    const yemekId = parseInt(req.body.yemek_id, 10);
    const puanDegeri = parseInt(req.body.puan, 10);
    const yorumMetni = req.body.yorum ? String(req.body.yorum).trim() : '';

    if (isNaN(yemekId)) {
      return res.status(400).json({ hata: 'Geçersiz yemek ID formatı.' });
    }

    if (isNaN(puanDegeri) || puanDegeri < 1 || puanDegeri > 5) {
      return res.status(400).json({ hata: 'Puan 1 ile 5 arasında bir tam sayı olmalıdır.' });
    }

    if (yorumMetni.length > 500) {
      return res.status(400).json({ hata: 'Yorum en fazla 500 karakter olabilir.' });
    }

    const yemekKontrol = await pool.query('SELECT id, ad FROM yemekler WHERE id = $1', [yemekId]);
    if (yemekKontrol.rows.length === 0) {
      return res.status(404).json({ hata: 'Puanlanmak istenen yemek bulunamadı.' });
    }

    const kayitSonuc = await pool.query(
      `INSERT INTO puanlar (kullanici_id, yemek_id, puan, yorum)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (kullanici_id, yemek_id)
       DO UPDATE SET puan = EXCLUDED.puan, yorum = EXCLUDED.yorum, olusturulma_tarihi = CURRENT_TIMESTAMP
       RETURNING *`,
      [kullanici.id, yemekId, puanDegeri, yorumMetni || null]
    );

    const io = req.app.get('io');
    if (io) {
      io.emit('yeni_degerlendirme_bildirimi', {
        mesaj: `${kullanici.full_name} "${yemekKontrol.rows[0].ad}" yemeğine ${puanDegeri} puan verdi.`,
        yemekId,
        yemekAdi: yemekKontrol.rows[0].ad,
        kullaniciAdi: kullanici.full_name,
        puan: puanDegeri,
        yorum: yorumMetni || null
      });
    }

    res.status(201).json({
      mesaj: 'Değerlendirmeniz kaydedildi.',
      degerlendirme: kayitSonuc.rows[0]
    });
  } catch (err) {
    console.error('Değerlendirme kaydetme hatası:', err);
    res.status(500).json({ hata: 'Değerlendirme kaydedilirken sunucu hatası oluştu.' });
  }
});

// 3. Uç Nokta: Kullanıcının kendi değerlendirmesini silmesi - DELETE /api/degerlendirmeler/:id
router.delete('/:id', girisGerekli, async (req, res) => {
  try {
    const degerlendirmeId = parseInt(req.params.id, 10);
    if (isNaN(degerlendirmeId)) {
      return res.status(400).json({ hata: 'Geçersiz değerlendirme ID formatı.' });
    }

    const kullanici = req.session.user;
    const yoneticiMi = kullanici.role === 'admin';

    const sorgu = yoneticiMi
      ? 'DELETE FROM puanlar WHERE id = $1 RETURNING id'
      : 'DELETE FROM puanlar WHERE id = $1 AND kullanici_id = $2 RETURNING id';

    const parametreler = yoneticiMi
      ? [degerlendirmeId]
      : [degerlendirmeId, kullanici.id];

    // Önce kaydın var olup olmadığına bakılır: yoksa 404, başkasınınsa 403
    const kayit = await pool.query('SELECT id, kullanici_id, yemek_id FROM puanlar WHERE id = $1', [degerlendirmeId]);
    if (kayit.rows.length === 0) {
      return res.status(404).json({ hata: 'Değerlendirme bulunamadı.' });
    }
    if (!yoneticiMi && kayit.rows[0].kullanici_id !== kullanici.id) {
      return res.status(403).json({ hata: 'Yalnızca kendi değerlendirmenizi silebilirsiniz.' });
    }

    await pool.query(sorgu, parametreler);

    const io = req.app.get('io');
    if (io) {
      io.emit('degerlendirme_silindi_bildirimi', {
        degerlendirmeId,
        yemekId: kayit.rows[0].yemek_id
      });
    }

    // Başarılı silmede gövdesiz 204 No Content döner
    res.status(204).send();
  } catch (err) {
    console.error('Değerlendirme silme hatası:', err);
    res.status(500).json({ hata: 'Değerlendirme silinirken sunucu hatası oluştu.' });
  }
});

module.exports = router;