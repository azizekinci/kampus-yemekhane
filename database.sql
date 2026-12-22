DROP TABLE IF EXISTS puanlar CASCADE;
DROP TABLE IF EXISTS yemekler CASCADE;
DROP TABLE IF EXISTS menuler CASCADE;
DROP TABLE IF EXISTS users CASCADE;

-- Öğrenci ve yönetici hesapları (rol: 'ogrenci' veya 'admin')
CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  full_name VARCHAR(100) NOT NULL,
  email VARCHAR(150) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role VARCHAR(20) NOT NULL DEFAULT 'ogrenci' CHECK (role IN ('ogrenci', 'admin')),
  olusturulma_tarihi TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Günlük menüler: aynı gün ve öğün için tek menü olabilir
CREATE TABLE menuler (
  id SERIAL PRIMARY KEY,
  tarih DATE NOT NULL,
  ogun VARCHAR(20) NOT NULL CHECK (ogun IN ('sabah', 'ogle', 'aksam')),
  olusturulma_tarihi TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (tarih, ogun)
);

-- Menüdeki yemekler (menu silinince yemekleri de silinir)
CREATE TABLE yemekler (
  id SERIAL PRIMARY KEY,
  menu_id INTEGER NOT NULL REFERENCES menuler(id) ON DELETE CASCADE,
  ad VARCHAR(150) NOT NULL,
  kategori VARCHAR(50) DEFAULT 'Ana Yemek',
  kalori INTEGER CHECK (kalori IS NULL OR kalori >= 0)
);

-- Öğrencilerin yemeklere verdiği puan ve yorumlar
-- Bir öğrenci aynı yemeğe yalnızca bir kez puan verebilir (tekrar verirse güncellenir)
CREATE TABLE puanlar (
  id SERIAL PRIMARY KEY,
  kullanici_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  yemek_id INTEGER NOT NULL REFERENCES yemekler(id) ON DELETE CASCADE,
  puan INTEGER NOT NULL CHECK (puan >= 1 AND puan <= 5),
  yorum TEXT,
  olusturulma_tarihi TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (kullanici_id, yemek_id)
);

CREATE INDEX idx_yemekler_menu_id ON yemekler(menu_id);
CREATE INDEX idx_puanlar_yemek_id ON puanlar(yemek_id);
