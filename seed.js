// Örnek veri betiği: `npm run seed`
// database.sql çalıştırıldıktan sonra kullanılır. Örnek yönetici/öğrenci hesapları,
// birkaç menü ve puan ekler. Tekrar çalıştırılırsa var olan kayıtları çoğaltmaz.
require('dotenv').config({ quiet: true });
const bcrypt = require('bcryptjs');
const pool = require('./db');

const ornekKullanicilar = [
  { full_name: 'Yemekhane Yöneticisi', email: 'admin@kampus.edu.tr', password: 'Admin123!', role: 'admin' },
  { full_name: 'Örnek Öğrenci', email: 'ogrenci@kampus.edu.tr', password: 'Ogrenci123!', role: 'ogrenci' }
];

const bugundenGunEkle = (gun) => {
  const t = new Date();
  t.setDate(t.getDate() + gun);
  const ay = String(t.getMonth() + 1).padStart(2, '0');
  const g = String(t.getDate()).padStart(2, '0');
  return `${t.getFullYear()}-${ay}-${g}`;
};

const ornekMenuler = [
  {
    tarih: bugundenGunEkle(0), ogun: 'ogle',
    yemekler: [
      { ad: 'Mercimek Çorbası', kategori: 'Çorba', kalori: 180 },
      { ad: 'Etli Kuru Fasulye', kategori: 'Ana Yemek', kalori: 420 },
      { ad: 'Pirinç Pilavı', kategori: 'Yardımcı Yemek', kalori: 300 },
      { ad: 'Cacık', kategori: 'Meze', kalori: 90 }
    ]
  },
  {
    tarih: bugundenGunEkle(0), ogun: 'aksam',
    yemekler: [
      { ad: 'Ezogelin Çorbası', kategori: 'Çorba', kalori: 170 },
      { ad: 'Tavuk Sote', kategori: 'Ana Yemek', kalori: 380 },
      { ad: 'Bulgur Pilavı', kategori: 'Yardımcı Yemek', kalori: 280 },
      { ad: 'Sütlaç', kategori: 'Tatlı', kalori: 260 }
    ]
  },
  {
    tarih: bugundenGunEkle(1), ogun: 'sabah',
    yemekler: [
      { ad: 'Haşlanmış Yumurta', kategori: 'Kahvaltılık', kalori: 80 },
      { ad: 'Beyaz Peynir ve Zeytin', kategori: 'Kahvaltılık', kalori: 210 },
      { ad: 'Domates Salatalık', kategori: 'Salata', kalori: 40 }
    ]
  },
  {
    tarih: bugundenGunEkle(1), ogun: 'ogle',
    yemekler: [
      { ad: 'Yayla Çorbası', kategori: 'Çorba', kalori: 160 },
      { ad: 'Karnıyarık', kategori: 'Ana Yemek', kalori: 450 },
      { ad: 'Makarna', kategori: 'Yardımcı Yemek', kalori: 320 },
      { ad: 'Ayran', kategori: 'İçecek', kalori: 70 }
    ]
  }
];

async function seed() {
  const kullaniciIdleri = {};
  for (const k of ornekKullanicilar) {
    const hash = await bcrypt.hash(k.password, 10);
    const sonuc = await pool.query(
      `INSERT INTO users (full_name, email, password_hash, role)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (email) DO UPDATE SET role = EXCLUDED.role
       RETURNING id`,
      [k.full_name, k.email, hash, k.role]
    );
    kullaniciIdleri[k.role] = sonuc.rows[0].id;
  }

  for (const m of ornekMenuler) {
    const menu = await pool.query(
      `INSERT INTO menuler (tarih, ogun) VALUES ($1, $2)
       ON CONFLICT (tarih, ogun) DO NOTHING RETURNING id`,
      [m.tarih, m.ogun]
    );
    if (menu.rows.length === 0) continue; // bu menü zaten var

    for (const y of m.yemekler) {
      const yemek = await pool.query(
        'INSERT INTO yemekler (menu_id, ad, kategori, kalori) VALUES ($1, $2, $3, $4) RETURNING id',
        [menu.rows[0].id, y.ad, y.kategori, y.kalori]
      );
      // Örnek öğrenci her yemeğe 3-5 arası bir puan verir
      await pool.query(
        `INSERT INTO puanlar (kullanici_id, yemek_id, puan, yorum) VALUES ($1, $2, $3, $4)
         ON CONFLICT (kullanici_id, yemek_id) DO NOTHING`,
        [kullaniciIdleri.ogrenci, yemek.rows[0].id, 3 + (yemek.rows[0].id % 3), null]
      );
    }
  }

  console.log('Örnek veriler eklendi.');
  console.log('Yönetici: admin@kampus.edu.tr / Admin123!');
  console.log('Öğrenci : ogrenci@kampus.edu.tr / Ogrenci123!');
}

seed()
  .catch((err) => {
    console.error('Seed hatası:', err.message);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
