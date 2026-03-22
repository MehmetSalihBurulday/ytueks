# YTÜ Ekstrem Sporlar - Blog ve Üye Paneli Sistemi

Yıldız Teknik Üniversitesi Ekstrem Sporlar Topluluğu için tam özellikli web uygulaması.

## Özellikler

### 1. Blog Sistemi
- Blog yazıları yayınlama ve yönetimi
- Kategori ve etiket sistematiği
- Görüntüleme sayıları
- Admin tarafından yazı ekleme/düzenleme/silme

### 2. Üye Paneli
- Kullanıcı kaydı ve girişi
- Profil yönetimi
- Ekipman (envanter) yönetimi
- Ekipman ödünç alma/verme sistemi
- Ödünç geçmişi takibi

### 3. Admin Dashboard
- Tüm üyeleri yönetme
- Blog yazılarını yönetme
- Ödünç işlemlerini izleme
- İstatistikler

## Gereklilikler

- Bun (v1.1+)
- SQLite (projede `database.sqlite` kullaniliyor)

## Kurulum

### 1. Bun Kurulumu

```bash
curl -fsSL https://bun.sh/install | bash
```

### 2. Bağımlılıkları Yükle

```bash
bun install
```

### 3. Environment Ayarları
`.env` dosyasını kontrol edin:
```
PORT=3000
JWT_SECRET=your-super-secret-key-change-this-in-production
NODE_ENV=development
```

### 4. Sunucuyu Başlat

```bash
bun run start
```

Veya geliştirme modunda (watch):

```bash
bun run dev
```

Sunucu `http://localhost:3000` adresinde çalışır.

Not: Node ile calistirmak isterseniz `bun run start:node` komutunu kullanabilirsiniz.

## API Endpoints

### Authentication
- `POST /api/auth/register` - Yeni üye kaydı
- `POST /api/auth/login` - Giriş
- `GET /api/auth/me` - Mevcut kullanıcı bilgisi

### Blog
- `GET /api/blog` - Tüm yazıları listele
- `GET /api/blog/:slug` - Yazı detayı
- `POST /api/blog` - Yeni yazı ekle (Admin)
- `PUT /api/blog/:id` - Yazı güncelle (Admin)
- `DELETE /api/blog/:id` - Yazı sil (Admin)

### Equipment (Ekipman)
- `GET /api/equipment` - Tüm ekipmanları listele
- `GET /api/equipment/:id` - Ekipman detayı
- `POST /api/equipment` - Yeni ekipman ekle (Admin)
- `PUT /api/equipment/:id` - Ekipman güncelle
- `DELETE /api/equipment/:id` - Ekipman sil

### Loans (Ödünç)
- `GET /api/loans` - Tüm ödünçler (Admin)
- `GET /api/loans/user/:userId` - Kullanıcının ödünçleri
- `POST /api/loans` - Ekipman ödünç al
- `PUT /api/loans/:id/return` - Ekipman döndür

### Users
- `GET /api/users` - Tüm üyeleri listele (Admin)
- `GET /api/users/:id` - Üye detayı
- `PUT /api/users/:id` - Profil güncelle
- `PUT /api/users/:id/status` - Üye durumunu değiştir (Admin)
- `PUT /api/users/:id/role` - Üye rolünü değiştir (Admin)

## Sayfalar

- `/` - Ana sayfa
- `/blog` - Blog listesi ve okuma
- `/member-login.html` - Giriş/Kayıt sayfası
- `/member-panel.html` - Üye paneli (gerekli: giriş)

## Proje Yapısı

```
/models        - Database şemaları
/routes        - API endpoints
/middleware    - Authentication ve validasyon
/public        - Static dosyalar (HTML, CSS, JS)
/server.js     - Ana Express uygulaması
/.env          - Environment değişkenleri
```

## Admin Oluşturma

Tarayıcı konsolunda ilk admin oluşturmak için:

1. Üye olarak kayıt yapın
2. SQLite veritabanında kullanıcıyı admin yapın:

```bash
sqlite3 database.sqlite "UPDATE Users SET role='admin' WHERE email='admin@yildiz.edu.tr';"
```

## Security Notes

1. `.env` dosyasında `JWT_SECRET` değerini production ortamında değiştirin
2. HTTPS kullanın
3. `database.sqlite` dosyasını güvende tutun
4. API rate limiting ekleyin
5. CORS ayarlarını kontrol edin

## Gelecek İyileştirmeler

- [ ] Görüntülü dosya yükleme
- [ ] Email doğrulama
- [ ] İki faktörlü kimlik doğrulama
- [ ] Arama ve filtreleme
- [ ] Bildirimler sistemi
- [ ] Sosyal medya integrasyonu
- [ ] Mobil uygulaması
- [ ] Analytics dashboard

## Lisans

MIT

## İletişim

ekstrem@yildiz.edu.tr
