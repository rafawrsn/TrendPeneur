# TrendPreneur Mobile App

TrendPreneur adalah aplikasi mobile (React Native / Expo SDK 58 + Expo Router + TypeScript) yang membantu calon pengusaha menemukan produk tren, melihat riwayat dan proyeksi grafik tren tahunan, serta mendapatkan analisis ketahanan produk 5–10 tahun ke depan berbasis AI yang disesuaikan dengan modal usaha.

---

## Memulai Cepat (Quick Start)

### 1. Prasyarat
- **Node.js**: Versi LTS genap yang didukung:
  - `>= 22.13.0` (lini v22)
  - `>= 24.3.0` (lini v24)
  - Atau `>= 26.0.0`
  *(Catatan: Rilis versi bernomor ganjil seperti Node 23 atau Node 25 tidak didukung oleh Expo SDK 58).*
- **Expo Go (iOS / Android)**: Versi Expo Go terbaru di iOS App Store hanya mendukung **Expo SDK 58**.
- **npm** atau **yarn**

### 2. Instalasi
```bash
npm install
```

### 3. Menjalankan Aplikasi (Mode Mock Default)
Secara default, aplikasi berjalan dalam **Mock Mode** (`EXPO_PUBLIC_USE_MOCK="true"`), sehingga aplikasi dapat berjalan end-to-end tanpa memerlukan backend aktif:
```bash
npm run dev
```

### 4. Pengecekan Tipe TypeScript
```bash
npm run typecheck
```

---

## Konfigurasi Lingkungan (`.env.example`)

Salin `.env.example` menjadi `.env`:
```env
# Mode Mock: "true" untuk simulasi lokal mandiri, "false" untuk menghubungkan ke backend
EXPO_PUBLIC_USE_MOCK=true

# Alamat API Backend (digunakan saat EXPO_PUBLIC_USE_MOCK=false)
EXPO_PUBLIC_API_URL=http://localhost:4000/api/v1

# Kunci simulasi admin untuk verifikasi pembayaran pada mode dev
EXPO_PUBLIC_DEV_ADMIN_KEY=dev-admin-secret-key
```

---

## Matriks Hak Akses (Access Matrix)

| Peran | Beranda & Cari Produk | Peluang Sekitar (LBS & Peta) | Grafik Tren & Detail | Modal & Profil | Paywall & Pembayaran | Notifikasi & Push Lab | AI Analyst (Baru & Riwayat) |
|---|:---:|:---:|:---:|:---:|:---:|:---:|:---:|
| **Guest (Tamu)** | ✅ | ✅ | ✅ | ❌ (ke Login) | ❌ (ke Login) | ❌ (ke Login) | ❌ (ke Login) |
| **Free User** | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ❌ (ke Paywall) |
| **Premium** | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ (Kuota 5/hari) |
| **Expired Premium** | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | Riwayat ✅ / Baru ❌ (Perpanjang) |

---

## Akun Demo Bawaan (Mock Mode)

| Tipe Akun | Email | Password | Status |
|---|---|---|---|
| **Free User** | `free@trendpreneur.id` | `Demo12345` | Belum berlangganan |
| **Premium User** | `premium@trendpreneur.id` | `Demo12345` | Langganan aktif 30 hari |
| **Registrasi Baru** | Email apa saja | Bebas (min. 8 karakter) | Kode OTP: `123456` |

---

## Nilai Placeholder (TBD / To Be Determined)

Komponen berikut berstatus **placeholder / demo** dan perlu disesuaikan sebelum produksi:
1. **Harga & Durasi Paket Langganan**: Rp49.000 / 30 hari (`src/config/plan.ts`).
2. **Kuota AI Harian**: 5 analisis per hari (`src/config/plan.ts`).
3. **Preset Modal (Capital Bands)**: Rentang modal mikro hingga menengah (`src/config/constants.ts`).
4. **Dokumen Hukum**: Syarat & Ketentuan, Kebijakan Privasi, dan Disclaimer (`app/legal/[doc].tsx`) berstatus draf yang perlu ditinjau oleh konsultan hukum.
5. **QRIS**: Gambar dan string QRIS adalah placeholder simulasi; digantikan dengan dynamic QRIS gateway (misal Midtrans/Xendit/manual static QRIS) pada fase backend.

---

## Alur Pembayaran & Simulasi Admin (Dev Mode)

1. Masuk sebagai pengguna Free atau daftar baru (OTP: `123456`).
2. Buka menu **Upgrade ke Premium** atau tab **AI Analyst**.
3. Sistem membuat permintaan pembayaran QRIS dengan kode unik (100–999).
4. Unggah screenshot bukti pembayaran (format JPG, PNG, WEBP <= 5 MB).
5. Pada layar **Status Pembayaran**, panel **Simulasi Admin (hanya demo)** akan muncul:
   - Klik **Tolak**: Pilih alasan penolakan -> status menjadi ditolak -> tombol **Unggah Ulang Bukti** aktif (maks. 3 kali).
   - Klik **Setujui**: Status disetujui -> akun menjadi Premium aktif -> notifikasi konfirmasi dikirim.

---

## Fitur Push Notification & Lab Simulator (Sprint 09)

Fitur Push Notification mengimplementasikan alur lengkap integrasi push service sesuai silabus Pemrograman Mobile Week 11:
1. **Registrasi Perangkat & Push Token (Task 01)**:
   - Permintaan runtime permission melalui dialog penjelasan (*pre-permission sheet*).
   - Pengaturan Android Notification Channels (`trend_alerts` dan `analysis`).
   - Pengambilan push token: otomatis mendeteksi ketersediaan EAS Project ID dan perangkat fisik, dengan *simulated token fallback* jika berjalan pada emulator atau Android Expo Go.
   - Pendaftaran push token ke server aplikasi (mockService / backend API).
2. **Pemicu & Pengiriman Notifikasi (Task 02)**:
   - Pemicu otomatis: saat hasil analisis AI berstatus `COMPLETED`, notifikasi push dikirimkan ke perangkat pengguna.
   - Pemicu manual: melalui layar **Simulator Admin (Push Lab)** (`/push-lab`) dengan dukungan jeda pengiriman (1s, 5s, 15s) untuk demo skenario foreground, background, dan cold start.
   - Filter preferensi: menghormati pengaturan toggle pengguna di menu Pengaturan.
3. **Respon Notifikasi & Deep Linking (Task 03)**:
   - Penanganan respons di seluruh lifecycle (Foreground, Background, dan Terminated/Cold Start).
   - Resolusi target dengan *Strict Regex Allowlist* (`/product/[slug]` dan `/analysis/[id]`).
   - Sinkronisasi dengan daftar notifikasi in-app pada layar `/notifications`.

Dokumentasi lengkap dan panduan demo 7-langkah tersedia di: [docs/PUSH_SPRINT09.md](file:///Users/muhammadarifin/projects/TrendPeneur/docs/PUSH_SPRINT09.md).

---

## Contoh Alur API Backend (Fase #2 / Server Reference)

Ketika backend Node.js/Express (`/server`) diaktifkan, alur interaksi API menggunakan kontrak endpoint berikut:

### 1. Registrasi Akun
```bash
curl -X POST http://localhost:4000/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Budi Santoso","email":"budi@example.com","password":"Password123"}'
```

### 2. Verifikasi Email / OTP
```bash
curl -X POST http://localhost:4000/api/v1/auth/verify-email \
  -H "Content-Type: application/json" \
  -d '{"email":"budi@example.com","code":"123456"}'
```

### 3. Masuk (Login)
```bash
curl -X POST http://localhost:4000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"budi@example.com","password":"Password123"}'
```

### 4. Buat Permintaan Pembayaran
```bash
curl -X POST http://localhost:4000/api/v1/payments \
  -H "Authorization: Bearer <ACCESS_TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{"planCode":"PREMIUM_MONTHLY"}'
```

### 5. Unggah Bukti Transfer
```bash
curl -X POST http://localhost:4000/api/v1/payments/<PAYMENT_ID>/proof \
  -H "Authorization: Bearer <ACCESS_TOKEN>" \
  -F "file=@/path/to/proof.jpg" \
  -F "note=Transfer via BCA"
```

### 6. Simulasi Persetujuan Admin (Dev Mode)
```bash
curl -X POST http://localhost:4000/api/v1/dev-admin/payments/<PAYMENT_ID>/approve \
  -H "x-dev-admin-key: dev-admin-secret-key"
```

### 7. Buat Analisis AI Produk
```bash
curl -X POST http://localhost:4000/api/v1/analyses \
  -H "Authorization: Bearer <ACCESS_TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{"productSlug":"kopi-susu-literan"}'
```

### 8. Polling Hasil Analisis
```bash
curl -X GET http://localhost:4000/api/v1/analyses/<ANALYSIS_ID> \
  -H "Authorization: Bearer <ACCESS_TOKEN>"
```

---

## Catatan Upgrade SDK 58

Aplikasi telah diperbarui dari Expo SDK 54 ke **Expo SDK 58** (`expo@^58.0.0`, `react@19.3.0`, `react-native@0.88.1`, `typescript@~6.0.3`, `expo-router@~58.0.0`) dengan perubahan minimal (*minimal changes*):

### Alasan Upgrade
1. **Dukungan Klien Expo Go**: Versi terbaru Expo Go di Apple App Store mewajibkan proyek berjalan di Expo SDK 58 agar dapat dijalankan langsung di perangkat fisik iOS.
2. **Adopsi New Architecture**: Expo SDK 58 mengaktifkan New Architecture secara default untuk performa rendering dan bridge-less execution yang lebih optimal.

### Ringkasan Perubahan Teknis
- **Expo Router (`app/_layout.tsx`)**: Menghapus 6 entri `<Stack.Screen name="...">` untuk folder tanpa `_layout.tsx` (`premium`, `analysis`, `product`, `category`, `profile`, `legal`) guna menghilangkan peringatan rute Metro `[Layout children]: No route named ... exists in nested children`. Seluruh concrete route anak (`premium/payment`, `analysis/[id]`, dsb.) tetap terlayani secara otomatis melalui konfigurasi `screenOptions={{ headerShown: false }}`.
- **Konfigurasi Proyek (`app.json`)**: Menghapus opsi `newArchEnabled: true` yang usang karena New Architecture kini aktif secara default pada SDK 58.
- **Dependensi Kerja**: Memasang `react-native-worklets` sebagai peer dependency resmi dari `react-native-reanimated@4.7.1`.
- **Kesesuaian Tipe TypeScript 6 & React 19**:
  - Menyesuaikan prop `ListEmptyComponent` pada `FlatList` agar menggunakan `undefined` alih-alih `null` sesuai strict typing RN 0.88.
  - Memperbarui pengetikan ref `TextInput` menggunakan `React.ComponentRef<typeof TextInput>`.
  - Mengganti `StyleSheet.absoluteFillObject` dengan `StyleSheet.absoluteFill`.
  - Mengalihkan komponen `StatusBar` di `app/camera.tsx` ke pustaka `expo-status-bar`.
- **Integritas Fitur Sprint Sebelumnya**:
  - Modul **Week 10 (Location-Based Services)**: `expo-location` dan `react-native-maps` tetap berfungsi dengan konfigurasi izin lokasi dan geofencing yang identik.
  - Modul **Week 11 (Push Notification)**: `expo-notifications`, `expo-device`, simulasi token, channel Android, dan penanganan tap response/deep link tetap utuh sesuai rancangan arsitektur.

