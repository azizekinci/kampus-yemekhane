// Not: Testler .env içindeki PostgreSQL veritabanına bağlanır.
// Önce database.sql çalıştırılmış olmalıdır. Testlerin oluşturduğu kayıtlar sonunda silinir.
const request = require('supertest');
const app = require('../server');
const pool = require('../db');

const ek = Date.now();
const ogrenciEmail = `test_ogrenci_${ek}@kampus.edu.tr`;
const adminEmail = `test_admin_${ek}@kampus.edu.tr`;
const sifre = 'TestSifre123';
// Gerçek menülerle çakışmasın diye uzak bir gelecek tarihi kullanılır
const testTarihi = `2099-${String((ek % 12) + 1).padStart(2, '0')}-${String((ek % 28) + 1).padStart(2, '0')}`;

const ogrenci = request.agent(app);
const admin = request.agent(app);
let menuId;
let yemekId;

beforeAll(async () => {
  await request(app).post('/api/auth/register').send({ full_name: 'Test Öğrenci', email: ogrenciEmail, password: sifre });
  await request(app).post('/api/auth/register').send({ full_name: 'Test Yönetici', email: adminEmail, password: sifre });
  await pool.query("UPDATE users SET role = 'admin' WHERE email = $1", [adminEmail]);
  await ogrenci.post('/api/auth/login').send({ email: ogrenciEmail, password: sifre });
  await admin.post('/api/auth/login').send({ email: adminEmail, password: sifre });
});

afterAll(async () => {
  await pool.query('DELETE FROM menuler WHERE tarih = $1', [testTarihi]);
  await pool.query('DELETE FROM users WHERE email = ANY($1)', [[ogrenciEmail, adminEmail]]);
  await pool.end();
});

describe('Genel uç noktalar', () => {
  test('GET /api/saglik - sunucu sağlık kontrolü 200 dönmeli', async () => {
    const res = await request(app).get('/api/saglik');
    expect(res.statusCode).toBe(200);
    expect(res.body.durum).toBe('ok');
  });

  test('GET /api/menuler - liste ve sayfalama bilgisi dönmeli', async () => {
    const res = await request(app).get('/api/menuler?sayfa=1&limit=5');
    expect(res.statusCode).toBe(200);
    expect(Array.isArray(res.body.veriler)).toBe(true);
    expect(res.body.sayfalama).toHaveProperty('mevcutSayfa', 1);
  });

  test('GET /api/istatistikler - istatistik özeti dönmeli', async () => {
    const res = await request(app).get('/api/istatistikler');
    expect(res.statusCode).toBe(200);
    expect(res.body).toHaveProperty('ozet');
    expect(Array.isArray(res.body.enYuksekPuanliYemekler)).toBe(true);
  });

  test('GET /api/olmayan-rota - 404 dönmeli', async () => {
    const res = await request(app).get('/api/olmayan-rota');
    expect(res.statusCode).toBe(404);
  });
});

describe('Kimlik doğrulama ve yetkilendirme', () => {
  test('Geçersiz e-posta ile kayıt 400 dönmeli', async () => {
    const res = await request(app).post('/api/auth/register').send({ full_name: 'X Y', email: 'bozuk', password: sifre });
    expect(res.statusCode).toBe(400);
  });

  test('Yanlış şifre ile giriş 401 dönmeli', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: ogrenciEmail, password: 'yanlis-sifre' });
    expect(res.statusCode).toBe(401);
  });

  test('Şifre veritabanında bcrypt hash olarak saklanmalı', async () => {
    const res = await pool.query('SELECT password_hash FROM users WHERE email = $1', [ogrenciEmail]);
    expect(res.rows[0].password_hash).not.toBe(sifre);
    expect(res.rows[0].password_hash).toMatch(/^\$2[aby]\$/);
  });

  test('Giriş yapmadan menü eklenememeli (401)', async () => {
    const res = await request(app).post('/api/menuler').send({ tarih: testTarihi, ogun: 'ogle', yemekler: [{ ad: 'Çorba' }] });
    expect(res.statusCode).toBe(401);
  });

  test('Öğrenci rolü menü ekleyememeli (403)', async () => {
    const res = await ogrenci.post('/api/menuler').send({ tarih: testTarihi, ogun: 'ogle', yemekler: [{ ad: 'Çorba' }] });
    expect(res.statusCode).toBe(403);
  });

  test('Giriş yapmadan puan verilememeli (401)', async () => {
    const res = await request(app).post('/api/degerlendirmeler').send({ yemek_id: 1, puan: 5 });
    expect(res.statusCode).toBe(401);
  });
});

describe('Menü ve değerlendirme akışı', () => {
  test('Yönetici geçersiz öğünle menü ekleyememeli (400)', async () => {
    const res = await admin.post('/api/menuler').send({ tarih: testTarihi, ogun: 'gece', yemekler: [{ ad: 'Çorba' }] });
    expect(res.statusCode).toBe(400);
  });

  test('Yönetici menü ekleyebilmeli (201)', async () => {
    const res = await admin.post('/api/menuler').send({
      tarih: testTarihi,
      ogun: 'ogle',
      yemekler: [{ ad: 'Mercimek Çorbası', kategori: 'Çorba', kalori: 180 }]
    });
    expect(res.statusCode).toBe(201);
    menuId = res.body.menu.id;
    yemekId = res.body.menu.yemekler[0].id;
  });

  test('Öğrenci puan verebilmeli; ikinci puan yeni kayıt değil güncelleme olmalı', async () => {
    const ilk = await ogrenci.post('/api/degerlendirmeler').send({ yemek_id: yemekId, puan: 4, yorum: 'Güzeldi' });
    expect(ilk.statusCode).toBe(201);
    const ikinci = await ogrenci.post('/api/degerlendirmeler').send({ yemek_id: yemekId, puan: 2 });
    expect(ikinci.statusCode).toBe(201);

    const liste = await request(app).get(`/api/degerlendirmeler/yemek/${yemekId}`);
    expect(liste.body.toplam).toBe(1);
    expect(liste.body.degerlendirmeler[0].puan).toBe(2);
  });

  test('Geçersiz puan (6) 400 dönmeli', async () => {
    const res = await ogrenci.post('/api/degerlendirmeler').send({ yemek_id: yemekId, puan: 6 });
    expect(res.statusCode).toBe(400);
  });

  test('Menü güncellenince mevcut yemeğin puanları korunmalı (PUT 200)', async () => {
    const res = await admin.put(`/api/menuler/${menuId}`).send({
      tarih: testTarihi,
      ogun: 'ogle',
      yemekler: [{ id: yemekId, ad: 'Mercimek Çorbası (Yeni)', kategori: 'Çorba', kalori: 190 }, { ad: 'Pilav' }]
    });
    expect(res.statusCode).toBe(200);
    expect(res.body.menu.yemekler).toHaveLength(2);

    const liste = await request(app).get(`/api/degerlendirmeler/yemek/${yemekId}`);
    expect(liste.body.toplam).toBe(1);
  });

  test('Öğrenci kendi değerlendirmesini silebilmeli (204)', async () => {
    const liste = await request(app).get(`/api/degerlendirmeler/yemek/${yemekId}`);
    const res = await ogrenci.delete(`/api/degerlendirmeler/${liste.body.degerlendirmeler[0].id}`);
    expect(res.statusCode).toBe(204);
  });

  test('Yönetici menüyü silebilmeli (204), sonra menü 404 olmalı', async () => {
    const sil = await admin.delete(`/api/menuler/${menuId}`);
    expect(sil.statusCode).toBe(204);
    const detay = await request(app).get(`/api/menuler/${menuId}`);
    expect(detay.statusCode).toBe(404);
  });
});
