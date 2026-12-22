# Kampüs Yemekhane Yönetim ve Değerlendirme Sistemi

Öğrencilerin günlük yemekhane menülerini görüntüleyip değerlendirebildiği, anlık bildirimler alabildiği ve yöneticilerin menü/değerlendirme yönetimi yapabildiği tam kapsamlı (full-stack) web uygulaması.

## Kullanılan Teknolojiler

* **Frontend:** React (Vite)
* **Backend:** Node.js, Express
* **Veritabanı:** PostgreSQL (`pg`)
* **Gerçek Zamanlı İletişim:** Socket.io
* **Kimlik Doğrulama & Güvenlik:** `express-session`, `bcryptjs`, `cors`, `dotenv`
* **Test:** Jest, Supertest

## Kurulum ve Çalıştırma Adımları

### 1. Repoyu Klonlayın
```bash
git clone [https://github.com/azizekinci/kampus-yemekhane.git](https://github.com/azizekinci/kampus-yemekhane.git)
cd kampus-yemekhane
```

### 2. Veritabanını Hazırlayın
PostgreSQL üzerinde `kampus_yemekhane` adında bir veritabanı oluşturun ve kök dizindeki `database.sql` dosyasını çalıştırarak tabloları oluşturun.

### 3. Ortam Değişkenlerini (`.env`) Ayarlayın
Kök dizindeki `.env.example` dosyasını kopyalayarak `.env` adında yeni bir dosya oluşturun ve kendi PostgreSQL bilgilerinizi girin:

```env
DB_USER=postgres
DB_HOST=localhost
DB_NAME=kampus_yemekhane
DB_PASSWORD=buraya_veritabani_sifrenizi_yazin
DB_PORT=5432
PORT=3000
SESSION_SECRET=buraya_gizli_anahtar_yazin
```

### 4. Backend Bağımlılıklarını Yükleyin ve Başlatın
```bash
npm install
npm start
```
Geliştirme modunda çalıştırmak için:
```bash
npm run dev
```

### 5. Frontend Bağımlılıklarını Yükleyin ve Başlatın
Yeni bir terminal açarak `client` klasörüne geçin:
```bash
cd client
npm install
npm run dev
```
## Testlerin Çalıştırılması

Projede Jest ve Supertest ile yazılmış entegrasyon testleri bulunmaktadır. Testleri çalıştırmak için kök dizinde:
```bash
npm test
```
## Örnek Kullanıcı Bilgileri

Uygulama kayıt (Register) ekranı üzerinden yeni öğrenci hesapları oluşturulabilir. Test ve inceleme için aşağıdaki örnek hesaplar kullanılabilir:

* **Admin Hesabı:**
  * E-posta: `1240606028@nku.edu.tr`
  * Şifre: `*********`
* **Öğrenci Hesabı:**
  * E-posta: `1240606010@nku.edu.tr`
  * Şifre: `*********`

*(Not: Kendi veritabanınızı sıfırdan kurduğunuzda bu bilgileri kayıt ekranından oluşturup, admin rolü için veritabanında `users` tablosundaki ilgili kaydın rolünü `admin` olarak güncelleyebilirsiniz.)*

## Ekran Görüntüleri

1. **Giriş Ekranı**
   ![Giriş Ekranı](screenshots/1-giris.png)
2. **Yönetici (Admin) Paneli**
   ![Admin Paneli](screenshots/2-admin.png)
3. **Değerlendirme ve İstatistikler**
   ![Değerlendirme ve İstatistikler](screenshots/3-degerlendirme.png)
4. **Öğrenci Görünümü**
   ![Öğrenci Görünümü](screenshots/4-ogrenci.png)

   ## Yapay Zekâ Aracı Kullanım Açıklaması

Bu projenin geliştirilmesi ve dokümantasyonu sürecinde yapay zekâ destekli araçlardan (Gemini vb.) aşağıdaki alanlarda faydalanılmıştır:

* Proje mimarisinin planlanması ve kod yapısının iyileştirilmesi
* Hata ayıklama (debugging) ve karşılaşılan teknik sorunların çözümü
* Test senaryolarının oluşturulmasına yönelik öneriler
* `README.md` dosyasının yapılandırılması ve düzenlenmesi

Üretilen tüm kodlar ve dokümantasyon içerikleri incelenmiş, test edilmiş ve projeye uygun şekilde düzenlenmiştir.