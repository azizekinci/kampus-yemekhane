const request = require('supertest');
const app = require('../server');
const pool = require('../db');

describe('Kampüs Yemekhane API Entegrasyon Testleri', () => {
  afterAll(async () => {
    await pool.end();
  });

  test('GET /api/saglik - Sunucu sağlık kontrolü başarılı dönmeli', async () => {
    const res = await request(app).get('/api/saglik');
    expect(res.statusCode).toBe(200);
    expect(res.body.durum).toBe('ok');
  });

  test('GET /api/menuler - Menü listesi ve sayfalama bilgisi dönmeli', async () => {
    const res = await request(app).get('/api/menuler?sayfa=1&limit=5');
    expect(res.statusCode).toBe(200);
    expect(Array.isArray(res.body.veriler)).toBe(true);
    expect(res.body.sayfalama).toHaveProperty('mevcutSayfa', 1);
  });

  test('POST /api/menuler - Yetkisiz kullanıcı menü ekleyememeli (401)', async () => {
    const res = await request(app)
      .post('/api/menuler')
      .send({
        tarih: '2026-12-20',
        ogun: 'ogle',
        yemekler: [{ ad: 'Mercimek Çorbası', kategori: 'Çorba', kalori: 180 }]
      });
    expect(res.statusCode).toBe(401);
  });

  test('POST /api/degerlendirmeler - Giriş yapmadan puan verilememeli (401)', async () => {
    const res = await request(app)
      .post('/api/degerlendirmeler')
      .send({ yemek_id: 1, puan: 5, yorum: 'Harika' });
    expect(res.statusCode).toBe(401);
  });

  test('GET /api/istatistikler - İstatistik özeti ve listeler dönmeli', async () => {
    const res = await request(app).get('/api/istatistikler');
    expect(res.statusCode).toBe(200);
    expect(res.body).toHaveProperty('ozet');
    expect(Array.isArray(res.body.enYuksekPuanliYemekler)).toBe(true);
  });

  test('GET /api/olmayan-rota - Geçersiz uç noktada 404 dönmeli', async () => {
    const res = await request(app).get('/api/olmayan-rota');
    expect(res.statusCode).toBe(404);
  });
});