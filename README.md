# Kampüs Yemekhane Menü ve Puanlama Sistemi

**BMB315 Web Programlama – Dönem Ödevi**
Aziz Ekinci · 1240606028

Öğrencilerin günlük yemekhane menülerini görüntüleyip yemekleri puanlayabildiği ve yorumlayabildiği, yöneticilerin menü ekleyip düzenleyebildiği, tüm değişikliklerin Socket.io ile anlık bildirildiği full-stack web uygulaması.

## Kullanılan Teknolojiler

| Katman | Teknoloji |
|---|---|
| Ön yüz | React 19 (Vite), React Router, Context API, Axios, socket.io-client, lucide-react |
| Arka uç | Node.js, Express 5 |
| Veritabanı | PostgreSQL (`pg`, parametreli sorgular) |
| Kimlik doğrulama | `express-session` (httpOnly çerez), `bcryptjs` ile şifre hash'leme, rol bazlı yetkilendirme |
| Ek özellik | **Socket.io** ile canlı bildirim |
| Test | Jest, Supertest |

## Özellikler

- **Ekranlar:** Giriş/Kayıt (`/giris`), Menü listesi (`/`), Menü detayı (`/menu/:id`), Menü ekleme (`/yonetim/menu/yeni`) ve düzenleme (`/yonetim/menu/:id/duzenle`).
- **Roller:** `ogrenci` (menüleri görür, puan ve yorum verir, kendi değerlendirmesini siler) ve `admin` (menü ekler, düzenler, siler; tüm değerlendirmeleri silebilir). Yönetici sayfaları ön yüzde, yönetici uç noktaları sunucuda korunur.
- **Liste işlemleri:** Yemek adı/kategori araması, tarih ve öğün filtresi, sayfalama.
- **Puanlama:** Her öğrenci bir yemeğe bir kez puan verir; tekrar verirse puanı güncellenir (veritabanında `UNIQUE(kullanici_id, yemek_id)`).
- **Canlı bildirim (Socket.io):** Yeni menü, menü güncelleme, menü silme ve yeni değerlendirme olayları tüm açık tarayıcılara anlık bildirim olarak gösterilir; liste ve detay sayfası kendini yeniler.
- **İstatistikler:** Toplam menü, değerlendirme ve öğrenci sayısı, genel ortalama, en beğenilen yemekler, kategori ortalamaları ve son değerlendirmeler.
- **Duyarlı tasarım:** Mobil ve masaüstü uyumlu arayüz.

## Veritabanı Şeması

`database.sql` dosyasında 4 tablo bulunur:

```
users (id, full_name, email UNIQUE, password_hash, role)
  │ 1
  │      menuler (id, tarih, ogun, UNIQUE(tarih, ogun))
  │        │ 1
  │        │ N
  │      yemekler (id, menu_id → menuler.id, ad, kategori, kalori)
  │ N      │ 1
  │        │ N
  └──── puanlar (id, kullanici_id → users.id, yemek_id → yemekler.id, puan 1-5, yorum,
                 UNIQUE(kullanici_id, yemek_id))
```

Yabancı anahtarlar `ON DELETE CASCADE` ile tanımlıdır: menü silinince yemekleri, yemek silinince puanları da silinir.

## REST API Uç Noktaları

| Metot | Uç nokta | Yetki | Başarılı yanıt |
|---|---|---|---|
| POST | `/api/auth/register` | Herkes | 201 |
| POST | `/api/auth/login` | Herkes | 200 |
| POST | `/api/auth/logout` | Giriş yapmış | 204 |
| GET | `/api/auth/me` | Giriş yapmış | 200 |
| GET | `/api/menuler?arama=&tarih=&ogun=&sayfa=&limit=` | Herkes | 200 |
| GET | `/api/menuler/:id` | Herkes | 200 |
| POST | `/api/menuler` | Yönetici | 201 |
| PUT | `/api/menuler/:id` | Yönetici | 200 |
| DELETE | `/api/menuler/:id` | Yönetici | 204 |
| GET | `/api/degerlendirmeler/yemek/:yemekId` | Herkes | 200 |
| POST | `/api/degerlendirmeler` | Giriş yapmış | 201 |
| DELETE | `/api/degerlendirmeler/:id` | Sahibi veya yönetici | 204 |
| GET | `/api/istatistikler` | Herkes | 200 |
| GET | `/api/saglik` | Herkes | 200 |

Hata durumlarında: `400` (geçersiz girdi), `401` (giriş yapılmamış), `403` (yetkisiz rol veya başkasının kaydı), `404` (kayıt bulunamadı), `409` (çakışan kayıt).

## Güvenlik Önlemleri

- **SQL Injection:** Tüm sorgular `$1, $2…` parametreleriyle çalışır; kullanıcı girdisi sorgu metnine eklenmez.
- **Şifreler:** `bcryptjs` ile hash'lenir; düz şifre hiçbir yerde saklanmaz.
- **Oturum:** httpOnly çerez kullanılır, girişte oturum kimliği yenilenir (session fixation koruması).
- **Sunucu tarafı doğrulama:** E-posta biçimi, şifre uzunluğu, tarih (`YYYY-MM-DD`), öğün (`sabah/ogle/aksam`), kalori, puan (1-5) ve yorum uzunluğu sunucuda kontrol edilir (`middleware/validasyon.js`).
- **XSS:** React tüm çıktıları otomatik olarak kodlar (escape); `dangerouslySetInnerHTML` kullanılmaz.
- **Gizli bilgiler:** Veritabanı şifresi ve oturum anahtarı `.env` dosyasındadır; `.env` depoya eklenmez (`.env.example` örnek olarak verilmiştir).

## Kurulum ve Çalıştırma

Gereksinimler: Node.js 20+, PostgreSQL 14+

### 1. Repoyu klonlayın
```bash
git clone https://github.com/azizekinci/kampus-yemekhane.git
cd kampus-yemekhane
```

### 2. Veritabanını oluşturun
PostgreSQL'de `kampus_yemekhane` adında bir veritabanı oluşturup şema betiğini çalıştırın:
```bash
createdb -U postgres kampus_yemekhane
psql -U postgres -d kampus_yemekhane -f database.sql
```

### 3. Ortam değişkenlerini ayarlayın
`.env.example` dosyasını `.env` adıyla kopyalayıp kendi bilgilerinizi girin:
```env
DB_USER=postgres
DB_HOST=localhost
DB_NAME=kampus_yemekhane
DB_PASSWORD=veritabani_sifreniz
DB_PORT=5432
PORT=3000
SESSION_SECRET=uzun_ve_rastgele_bir_anahtar
```
> Ön yüz, arka ucu `http://localhost:3000` adresinde bekler. Farklı bir port kullanırsanız `client/.env` dosyasına `VITE_API_URL=http://localhost:PORT` ekleyin.

### 4. Arka ucu kurun, örnek verileri ekleyin ve başlatın
```bash
npm install
npm run seed     # örnek kullanıcılar, menüler ve puanlar
npm start        # veya geliştirme modu için: npm run dev
```

### 5. Ön yüzü başlatın (yeni bir terminalde)
```bash
cd client
npm install
npm run dev
```
Uygulama: http://localhost:5173

## Örnek Kullanıcı Bilgileri

`npm run seed` komutu aşağıdaki hesapları oluşturur:

| Rol | E-posta | Şifre |
|---|---|---|
| Yönetici | `admin@kampus.edu.tr` | `Admin123!` |
| Öğrenci | `ogrenci@kampus.edu.tr` | `Ogrenci123!` |

Kayıt ekranından oluşturulan yeni hesaplar her zaman `ogrenci` rolüyle açılır.

## Testler

`tests/api.test.js` dosyasında Jest + Supertest ile yazılmış **17 otomatik test** vardır: sağlık kontrolü, listeleme ve sayfalama, kayıtta girdi doğrulama, hatalı girişte 401, bcrypt hash kontrolü, 401/403 yetki kontrolleri, menü ekleme/güncelleme/silme (201/200/204), puanın güncellenmesi, geçersiz puanda 400 ve değerlendirme silme. Testler `.env` dosyasındaki veritabanını kullanır ve oluşturdukları kayıtları sonunda siler.

```bash
npm test
```

## Ekran Görüntüleri

1. **Giriş Ekranı**
   ![Giriş Ekranı](screenshots/1-giris.png)
2. **Menü Listesi (arama, filtre, sayfalama ve istatistikler)**
   ![Menü Listesi](screenshots/2-menu-listesi.png)
3. **Menü Detayı (puanlama ve yorumlar)**
   ![Menü Detayı](screenshots/3-menu-detay.png)
4. **Menü Ekleme / Düzenleme (yönetici)**
   ![Menü Ekleme](screenshots/4-menu-ekleme.png)
5. **Mobil Görünüm**
   ![Mobil Görünüm](screenshots/5-mobil.png)

## Proje Yapısı

```
├── server.js              # Express + Socket.io sunucusu
├── db.js                  # PostgreSQL bağlantı havuzu
├── database.sql           # Şema betiği
├── seed.js                # Örnek veri betiği
├── middleware/            # Yetkilendirme, doğrulama, hata yakalama
├── routes/                # auth, menu, degerlendirme, istatistik
├── tests/                 # Jest + Supertest testleri
└── client/                # React (Vite) ön yüz
    └── src/
        ├── context/       # AuthContext (oturum durumu)
        ├── pages/         # Giriş, Liste, Detay, Menü Formu ekranları
        ├── components/    # Navbar, MenuCard, AdminMenuForm, StatsPanel, YemekDegerlendirme
        └── services/      # Axios API ve Socket.io istemcisi
```

## Yapay Zekâ Aracı Kullanım Açıklaması

Bu projede yapay zekâ destekli araçlardan aşağıdaki şekilde yararlanılmıştır:

- **Gemini:** Proje mimarisinin planlanması, hata ayıklama, test senaryoları için öneriler ve README'nin ilk düzenlemesi.
- **Claude (Anthropic):** Teslim öncesi kodun ödev yönergesine göre gözden geçirilmesi. Bu inceleme sonucunda; puanlama için eksik `UNIQUE` kısıtı ve istatistik sorgusundaki tablo adı hataları düzeltildi, silme işlemlerinde 204 durum kodu, sunucu tarafı doğrulama (`validasyon.js`), menü detay ve düzenleme ekranları (React Router), oturumun `/auth/me` ile doğrulanması, ek Socket.io olayları, örnek veri betiği ve ek testler eklendi.

Yapay zekâdan gelen tüm öneriler tarafımdan incelenmiş, çalıştırılarak test edilmiş ve projeye uyarlanmıştır.
