# Panduan Deploy Ruang Meta ke Vercel melalui GitHub

Aplikasi **Ruang Meta (Pak GuruAI Studio)** sudah dilengkapi konfigurasi siap pakai:
- `vercel.json` (konfigurasi build Vite, folder output `dist`, SPA rewrite, dan header cache aset).
- `.vercelignore` (mengecualikan file non-produksi saat deploy ke Vercel).
- `.github/workflows/ci.yml` (validasi otomatis `npm run lint` dan `npm run build` di GitHub).

---

## Langkah 1: Push Project ke Repository GitHub

1. Buat repository baru di [GitHub](https://github.com/new) (misalnya `ruang-meta`).
2. Jalankan perintah berikut di terminal folder project Anda:

```bash
git init
git add .
git commit -m "Initial commit: Ruang Meta"
git branch -M main
git remote add origin https://github.com/USERNAME_ANDA/ruang-meta.git
git push -u origin main
```

---

## Langkah 2: Import & Deploy Otomatis di Vercel

1. Login ke [Vercel Dashboard](https://vercel.com/new) menggunakan akun **GitHub** Anda.
2. Klik **Add New... → Project**, lalu pilih repository `ruang-meta`.
3. Vercel akan membaca `vercel.json` secara otomatis:
   - **Framework Preset**: `Vite`
   - **Install Command**: `npm install`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
4. *(Opsional)* Jika Anda ingin memakai project Firebase sendiri melalui Environment Variables, tambahkan di menu **Environment Variables** pada Vercel sesuai `.env.example`:
   - `VITE_FIREBASE_API_KEY`
   - `VITE_FIREBASE_AUTH_DOMAIN`
   - `VITE_FIREBASE_PROJECT_ID`
   - `VITE_FIREBASE_STORAGE_BUCKET`
   - `VITE_FIREBASE_MESSAGING_SENDER_ID`
   - `VITE_FIREBASE_APP_ID`
   - `VITE_FIREBASE_DATABASE_ID`
   *(Jika tidak diisi, aplikasi tetap berjalan menggunakan konfigurasi bawaan di `firebase-applet-config.json` atau Mode Lokal).*
5. Klik **Deploy** dan tunggu sekitar 1 menit hingga situs aktif di domain `*.vercel.app`.

---

## Catatan Penting (Firebase)

Jika nanti Anda mengaktifkan Firebase Authentication atau membatasi domain API Key di Google Cloud / Firebase Console:
- Tambahkan domain Vercel Anda (misalnya `ruang-meta.vercel.app`) ke **Firebase Console → Authentication → Settings → Authorized domains** serta daftar **HTTP referrers** API key jika pembatasan domain diaktifkan.

Setiap kali Anda melakukan `git push` ke branch `main` di GitHub, Vercel akan otomatis membangun ulang dan memperbarui versi live aplikasi Anda.
