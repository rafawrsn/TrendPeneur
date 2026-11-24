# Dokumentasi Fitur Push Notification (Sprint 09 - Week 11)

Dokumentasi ini menjelaskan implementasi fitur **Push Notification** pada aplikasi **TrendPreneur** (Expo SDK 58 + Expo Router + TypeScript) sesuai silabus mata kuliah Pemrograman Mobile.

---

## 1. Ringkasan Fitur

Fitur Push Notification memungkinkan TrendPreneur menyampaikan informasi pembaruan penting secara *real-time* kepada pengguna bahkan saat aplikasi sedang tidak dibuka (background maupun terminated).

Dua use case utama yang diimplementasikan:
1. **Pemberitahuan Lonjakan Tren Produk (`trend_alert`)**: Mengabarkan produk yang mengalami peningkatan momentum signifikan dan mengarahkan pengguna langsung ke layar detail produk (`/product/[slug]`).
2. **Pemberitahuan Analisis AI Selesai (`analysis_ready`)**: Mengabarkan saat proses komputasi ketahanan produk 5–10 tahun berbasis AI telah selesai dan mengarahkan pengguna ke halaman hasil analisis (`/analysis/[id]`).

---

## 2. Diagram Alur Arsitektur (Text Flow Diagram)

```text
+---------------------------------------------------------------------------------------------------+
| 1. Registrasi Perangkat (Task 01)                                                                |
|                                                                                                   |
| [Mobile App]                                                                                      |
|       |                                                                                           |
|       +---> Request Permission (Runtime) ---> User: Allow / Deny                                  |
|       |                                                                                           |
|       +---> Setup Android Channels ('trend_alerts', 'analysis')                                   |
|       |                                                                                           |
|       +---> getPushToken() ---> Real Expo Token / Simulated Fallback                              |
|       |                                                                                           |
|       +---> registerDevice() ---> [mockService / Application Server] (Token disimpan per akun)   |
+---------------------------------------------------------------------------------------------------+
                                                |
                                                v
+---------------------------------------------------------------------------------------------------+
| 2. Pemicu & Pengiriman Notifikasi (Task 02)                                                       |
|                                                                                                   |
| [Pemicu Event]: Analisis AI Selesai / Admin Simulator (Push Lab) / Lonjakan Tren                  |
|       |                                                                                           |
|       v                                                                                           |
| [mockService / deliverPush]: Validasi preferensi notifikasi user & simpan ke daftar in-app        |
|       |                                                                                           |
|       v                                                                                           |
| [src/push/mockPushServer]:                                                                        |
|       |                                                                                           |
|       +---> Real Token (iOS/Standalone)   ---> HTTP POST ke Expo Push API (exp.host/--/api/v2)   |
|       |                                                                                           |
|       +---> Simulated Token (Android Expo Go) ---> Local Schedule (scheduleNotificationAsync)     |
|                                                                                                   |
|       v                                                                                           |
| [Mobile OS (Android / iOS)]: Menerima sinyal, memproses channel, dan menampilkan banner notifikasi|
+---------------------------------------------------------------------------------------------------+
                                                |
                                                v
+---------------------------------------------------------------------------------------------------+
| 3. Respon Interaksi & Deep Linking (Task 03)                                                      |
|                                                                                                   |
| [User Mengetuk Banner Notifikasi / Item Notifikasi]                                              |
|       |                                                                                           |
|       v                                                                                           |
| [useNotificationResponse / resolveNotificationTarget (Strict Allowlist)]:                         |
|       |                                                                                           |
|       +---> data.screen === 'product'  ---> router.push('/product/' + slug)                      |
|       |                                                                                           |
|       +---> data.screen === 'analysis' ---> router.push('/analysis/' + id) [Protected by Auth]   |
+---------------------------------------------------------------------------------------------------+
```

---

## 3. Struktur Berkas (File Structure)

```text
TrendPeneur/
├── app/
│   ├── _layout.tsx                     # Inisialisasi setupNotificationHandler & Observer hook
│   ├── notifications.tsx               # Sinkronisasi daftar notifikasi in-app & navigasi tap
│   ├── settings.tsx                    # Menu pengaturan status izin, token masked, & kategori
│   └── push-lab.tsx                    # Layar Simulator Admin untuk pengujian pengiriman push (Task 02)
├── src/
│   ├── api/
│   │   ├── types.ts                    # Skema Zod NotificationPreferences, PushPayload, AppNotification
│   │   ├── service.ts                  # Kontrak TrendPreneurService (registerDevice, unregisterDevice, dsb)
│   │   ├── mockService.ts              # Implementasi mock backend (deliverPush, auto-trigger analisis)
│   │   └── httpService.ts              # Implementasi HTTP client ke backend nyata
│   ├── config/
│   │   └── env.ts                      # Konfigurasi EAS_PROJECT_ID, IS_MOCK, dsb
│   ├── mock/
│   │   └── store.ts                    # Penyimpanan mock state perangkat (devices) & preferensi
│   ├── push/
│   │   ├── notifications.ts            # Handler, permission, Android channels, getPushToken
│   │   ├── mockPushServer.ts           # Simulasi pengiriman server (Expo Push API / local schedule)
│   │   ├── usePushRegistration.ts      # Hook registrasi perangkat & siklus login/logout
│   │   └── useNotificationResponse.ts  # Hook listener respon tap, foreground, & deep linking allowlist
│   └── stores/
│       └── push.ts                     # Zustand store (permissionStatus, token, events log)
├── app.json                            # Plugin expo-notifications & permission Android/iOS
├── package.json                        # Dependensi expo-notifications (~58.1.9) & expo-device (~58.0.5)
└── docs/
    └── PUSH_SPRINT09.md                # Dokumentasi sprint (berkas ini)
```

---

## 4. Pemetaan Task Silabus ke Berkas Kode

| Task Silabus | Deskripsi Silabus | Berkas & Lokasi Implementasi |
|---|---|---|
| **Task 01: Register Device for Notification** | Request permission, generate push token, kirim dan simpan token di server aplikasi | `src/push/notifications.ts` (`getPermissionStatus`, `requestPermission`, `getPushToken`), `src/push/usePushRegistration.ts`, `src/stores/push.ts`, `src/api/service.ts`, `src/api/mockService.ts` (`registerDevice`, `unregisterDevice`) |
| **Task 02: Send Push Notification** | Pengiriman notifikasi dari server dengan payload terstruktur (title, body, data), token penerima, dan delay | `src/push/mockPushServer.ts` (`sendPush`), `src/api/mockService.ts` (`deliverPush`, auto-trigger di `processAnalysis`), `app/push-lab.tsx` (Admin Simulator) |
| **Task 03: Handle Notification Response** | Listener respon tap notifikasi, pembacaan payload, sanitasi target layar (strict allowlist), dan routing ke halaman tujuan | `src/push/useNotificationResponse.ts` (`useNotificationResponse`, `resolveNotificationTarget`), `app/notifications.tsx` (sinkronisasi tap in-app), `app/_layout.tsx` |

---

## 5. Konfigurasi EAS Project ID (Untuk Push Token Fisik)

Secara bawaan, aplikasi berjalan menggunakan **simulated token fallback** sehingga dapat langsung didemokan di emulator, Android Expo Go, maupun peramban web tanpa konfigurasi tambahan.

Jika ingin menghasilkan token Expo asli (**genuine Expo Push Token**) pada perangkat fisik:
1. Pastikan telah memiliki akun Expo di [expo.dev](https://expo.dev).
2. Masuk melalui terminal:
   ```bash
   npx eas login
   ```
3. Inisialisasi proyek EAS:
   ```bash
   npx eas init
   ```
4. Salin `projectId` yang didapatkan ke dalam berkas `.env`:
   ```env
   EXPO_PUBLIC_EAS_PROJECT_ID=xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx
   ```
   Aplikasi secara otomatis membaca `projectId` melalui urutan prioritas:
   `Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId ?? process.env.EXPO_PUBLIC_EAS_PROJECT_ID`.

---

## 6. Skenario Uji 7 Langkah Demo Praktikum

Sesuai panduan demonstrasi penilaian praktikum Week 11 (Sprint 09):

1. **Jalankan Aplikasi (`npm run dev`)**:
   Aplikasi terbuka dalam mode mock (`EXPO_PUBLIC_USE_MOCK=true`). Masuk menggunakan akun demo:
   - Email: `free@trendpreneur.id` atau `premium@trendpreneur.id`
   - Password: `Demo12345`
2. **Minta Izin Notifikasi (Request Permission)**:
   - Buka tab **Akun** -> menu **Pengaturan**.
   - Pada bagian **Notifikasi**, klik tombol **Aktifkan Notifikasi**.
   - Muncul lembar penjelasan (Sheet). Klik **Aktifkan Sekarang**.
   - Dialog izin sistem runtime akan muncul; pilih **Allow / Izinkan**.
3. **Daftarkan Perangkat (Register Device)**:
   - Aplikasi otomatis memanggil `registerDevice` ke mock server.
   - Status server berubah menjadi **Terdaftar** dengan indikator hijau.
4. **Periksa Push Token**:
   - Status menampilkan **Tipe Token** (`Asli (Expo)` atau `Simulasi (Local)`).
   - Nilai token ditampilkan secara aman (masked: 20 karakter pertama + `...`).
5. **Kirim Notifikasi (Send Notification)**:
   - Di Pengaturan, klik menu **Simulator Admin (Push Lab)**.
   - Pilih opsi jeda pengiriman (misal: `⚡ Sekarang` atau `⏳ 5 Detik`).
   - Tekan tombol **Kirim: Tren Produk Naik** atau **Kirim: Analisis Selesai**.
6. **Terima Notifikasi (Receive Notification)**:
   - **Foreground**: Banner notifikasi muncul langsung di atas layar saat aplikasi aktif; log mencatat event `received [foreground]`, dan badge lonceng di menu notifikasi tersinkronisasi.
   - **Background**: Pilih jeda `5 Detik`, tekan tombol kirim, lalu segera tekan tombol Home atau kunci layar. Sistem operasi menampilkan banner notifikasi di tray/lock screen.
7. **Ketuk Notifikasi & Buka Halaman Tujuan (Tap & Deep Linking)**:
   - Ketuk banner notifikasi yang muncul.
   - Aplikasi membaca data payload melalui `resolveNotificationTarget`.
   - Notifikasi tren membuka detail produk `/product/[slug]`.
   - Notifikasi analisis membuka detail analisis `/analysis/[id]`.
   - Log mencatat event `tapped [background]` atau `cold-start-tapped [terminated]`.

---

## 7. Tabel Batasan & Karakteristik Platform (Limitations)

| Aspek / Lingkungan | Perilaku & Solusi Penanganan |
|---|---|
| **Android Expo Go (SDK 53+)** | Expo Go pada Android SDK 53+ tidak mendukung remote push notifications tanpa build standalone / development client. **Solusi:** Aplikasi otomatis mendeteksi dan beralih ke *simulated token* (`ExponentPushToken[SIMULATED-...]`) dan menjadwalkan notifikasi lokal via `scheduleNotificationAsync` dengan payload yang identik. |
| **Web Browser (`react-native-web`)** | Web tidak mendukung APNs maupun Expo native push channels. **Solusi:** Seluruh fungsi push di-*guard* dengan `Platform.OS !== 'web'`. Halaman pengaturan menampilkan banner info: *"Push notification tersedia di aplikasi mobile"*, dan aplikasi web tidak mengalami crash. |
| **Pengiriman Client-Side** | Pengiriman push dari berkas `src/push/mockPushServer.ts` dilakukan langsung dari client HANYA untuk demonstrasi praktikum. **Catatan:** Pada lingkungan produksi sesungguhnya, pengiriman wajib dilakukan oleh Application Server backend demi keamanan API key dan kredensial. |
| **Background Wakeup** | Pengiriman notifikasi lokal/simulasi tidak menjalankan background task OS tambahan di luar kemampuan bawaan scheduler OS. |
| **Izin Ditolak (Permission Denied)** | Ketika izin sistem ditolak pengguna, aplikasi menampilkan badge "Ditolak" dan tombol "Buka Pengaturan" yang memanggil `Linking.openSettings()`. |
| **Keamanan Deep Link** | Payload `data.screen` divalidasi menggunakan *Strict Regex Allowlist* (`^[a-z0-9-]+$` untuk produk dan `^[A-Za-z0-9_-]+$` untuk analisis). Payload yang tidak dikenal atau berbahaya akan diabaikan tanpa error. |
