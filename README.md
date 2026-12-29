# Ders Yönetim Sistemi

WEB 203 Veritabanı Yönetim Sistemleri final projesi. Next.js ve Supabase ile geliştirilmiştir.

- `supabase/sema.sql`: tablolar, kısıtlar, tetikleyiciler, RLS politikaları ve Storage bucket'ları
- `app/`, `bilesenler/`, `lib/`, `proxy.ts`: arayüz ve oturum yönetimi

## Kurulum

### 1. Supabase

1. [supabase.com](https://supabase.com) üzerinde yeni bir proje oluşturun. Data API açık kalmalıdır.
2. **SQL Editor**'de `supabase/sema.sql` dosyasının tamamını yapıştırıp bir kez çalıştırın.
3. **Authentication** bölümündeki e-posta sağlayıcısı ayarlarında **Confirm email** seçeneğini kapatın.
   Supabase'in yerleşik e-posta hizmeti yalnızca proje ekibindeki adreslere ileti gönderir. Seçenek açık
   kalırsa başka kullanıcılar canlı bağlantı üzerinden hesap açamaz.
4. Proje adresini (Project URL) ve **Settings > API Keys** bölümündeki yayımlanabilir anahtarı
   (`sb_publishable_...`) kopyalayın. `secret` veya `service_role` anahtarını kullanmayın.

### 2. GitHub

GitHub'da boş bir depo oluşturun ve proje klasöründe şu komutları çalıştırın:

```bash
git init
git add .
git commit -m "Ders yönetim sistemi"
git branch -M main
git remote add origin https://github.com/KULLANICI/DEPO.git
git push -u origin main
```

### 3. Vercel

1. [vercel.com](https://vercel.com) üzerinde **Add New > Project** ile GitHub deposunu seçin.
2. **Environment Variables** bölümüne şu iki değişkeni ekleyin ve **Deploy**'a basın:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`

### 4. İlk yönetici

Canlı adreste kendinize bir hesap açın. Sonra Supabase panelinde **Table Editor > kullanicilar**
tablosunda kendi satırınızın `rol` değerini `yonetici` yapın. Diğer roller uygulamadaki **Yönetim**
sayfasından değiştirilir.

## Yerelde çalıştırma

`.env.example` dosyasını `.env.local` adıyla kopyalayıp değerleri doldurun, sonra:

```bash
npm install
npm run dev
```
