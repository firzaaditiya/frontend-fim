# FIM Frontend

[English](README.en.md)

**Versi 1.8.0** (`package.json`; sama dengan rilis backend). Versi aplikasi
hanya ditampilkan di halaman Sistem setelah login.

Dasbor web untuk FIM (File Integrity Monitoring): memantau status
pemindaian, meninjau ledger, mengelola karantina, dan mengatur daemon.
Backend ada di repository terpisah:
[firzaaditiya/backend-fim](https://github.com/firzaaditiya/backend-fim).

## Versi

Rentang di `package.json` dimulai dari versi yang terkunci di
`package-lock.json`; `npm ci` memasang persis versi berikut.

| Komponen | Versi |
| --- | --- |
| Node.js | ≥ 22.12.0 (`engines`); `.nvmrc`: 24 |
| React / React DOM | 19.2.6 |
| react-router-dom | 7.18.5 |
| Vite | 8.3.6 |
| TypeScript | 6.0.3 |
| Tailwind CSS / `@tailwindcss/vite` | 4.3.0 |
| axios | 1.21.0 |
| recharts | 3.8.1 |
| lucide-react | 1.16.0 |
| ESLint | 10.14.0 |
| Vitest / Testing Library (dev) | 5.1.2 / 16.3.3 |

## Pengembangan

Cara tercepat di Windows — backend dan dasbor sekaligus, dari repository
backend (kedua repository berdampingan):

```powershell
cd ..\backend-fim
powershell -ExecutionPolicy Bypass -File scripts\demo.ps1
```

Panduan demo lengkap ada di backend: `docs/DEMO.md`. Langkah manual:

1. Jalankan backend lokal dari repository backend — satu perintah, semua
   data di `.run/`:

   ```bash
   scripts/dev.sh                                            # Linux/macOS
   powershell -ExecutionPolicy Bypass -File scripts\dev.ps1  # Windows
   ```

2. Jalankan dasbor:

   ```bash
   npm ci
   cp .env.example .env          # FIM_API_PORT=8080
   npm run dev
   ```

   Windows PowerShell: `npm.cmd ci`, `Copy-Item .env.example .env`,
   `npm.cmd run dev`.

3. Buka `http://localhost:3000`, pilih **Setup admin pertama**, masuk,
   lalu di Settings jalankan **Inisialisasi baseline** dan **Mulai
   monitoring**.

Vite mem-proxy `/api` ke `http://127.0.0.1:<FIM_API_PORT>` dan meneruskan
header `Host` asli (seperti Nginx di produksi), sehingga pemeriksaan
same-origin backend tidak menolak request dari dev server. `strictPort`
aktif: bila port 3000 terpakai, dev server gagal start alih-alih pindah
port.

## Tes

```bash
npm test             # Vitest: pemetaan error API (ID/EN), PanelError, LiveUptime
```

Tes berada di samping kodenya (`src/**/*.test.ts(x)`) dan tidak ikut ke
`dist/`. CI (`.github/workflows/ci.yml`) menjalankan `npm ci`, lint, test,
build, dan `npm audit --omit=dev` untuk setiap push dan pull request.

## Build produksi

```bash
npm ci
npm run lint
npm test
npm run build        # tsc -b && vite build → dist/
npm run preview      # pratinjau lokal di port 4173
```

**Produksi saat ini** menyajikan `dist/` dengan PM2 (`:3001`) di balik
proxy yang sudah ada; untuk memperbarui, salin `dist/` baru ke folder yang
disajikan PM2. Nginx statis di bawah ini adalah alternatif untuk host baru.

`dist/` tidak di-commit. Di produksi, Nginx menyajikan isi `dist/`
langsung sebagai berkas statis (tanpa Node di server) dan meneruskan
`/api/` ke backend `127.0.0.1:8080`, sehingga dasbor dan API berada di
**satu origin** dan cookie sesi berlaku tanpa CORS. Konfigurasi siap pakai:
`deploy/nginx/fim.conf` di repository backend; langkah lengkap untuk VPS
Ubuntu: `docs/DEPLOY.md` di repository backend. `proxy_buffering off` di
`/api/` wajib untuk SSE, dan HTTPS wajib karena cookie sesi bertanda
`Secure`.

## Halaman

| Rute | Isi |
| --- | --- |
| `/secure-gate` | Login, dan setup Super Admin pertama bila belum ada |
| `/dashboard` | Ringkasan berkas/anomali/karantina, grafik performa siklus, aktivitas terbaru, daftar karantina, verifikasi terjadwal terakhir |
| `/audit-trail` | Ledger dengan pencarian dan filter aksi, detail blok, verifikasi rantai dan digest baseline, ekspor JSON |
| `/settings` | Monitoring, baseline, maintenance, watch path dan pengecualian, Telegram, webhook backup, akun Auditor |
| `/system` | Versi, OS, Go, uptime, mode karantina, watch path |

Bahasa Indonesia dan Inggris tersedia (`src/lib/i18n.tsx`); pilihan
disimpan di `localStorage` sebagai `fim_lang`.

## Sesi dan keamanan

- Login `POST /api/v1/secure-gate` (path di-hardcode di `src/lib/api.ts`,
  `App.tsx`, `Layout.tsx`). Server menulis cookie HttpOnly `fim_session`;
  JavaScript tidak pernah melihat token.
- Sesi dipulihkan setelah refresh lewat `GET /api/v1/auth/me` dan diakhiri
  lewat `POST /api/v1/auth/logout`, yang juga mencabut token di server.
- Respons 401 di luar `/auth/*` memicu logout lokal dan kembali ke halaman
  login.
- Tidak ada token di `localStorage`; sisa token dari versi lama dihapus
  saat aplikasi dibuka.
- Kontrol yang dinonaktifkan untuk Auditor hanyalah kenyamanan; semua
  otorisasi ditegakkan backend.
- Pesan error tidak menampilkan teks mentah dari server: `src/lib/errors.ts`
  memetakan field `code` dari backend ke pesan i18n, lalu ke kelas status
  (server tak terjangkau, 429 dengan `Retry-After`, 403, 5xx).
- Panel yang gagal dimuat menampilkan "Gagal memuat data" dengan tombol
  coba lagi — tidak pernah tampil sebagai keadaan kosong.
- Sesi yang ditolak server (401) mengembalikan pengguna ke halaman login
  dengan penjelasan "sesi berakhir".
- Pembaruan realtime memakai SSE (`/api/v1/events`) dengan reconnect
  backoff hingga 15 detik; polling hanya berjalan saat SSE terputus.

## Docker (khusus pengembangan lokal)

`Dockerfile` di sini dipakai oleh `docker compose up --build` di
repository backend (dasbor di `http://localhost:8088`). Docker tidak
dipakai di server produksi.

## Keamanan dependensi

`npm audit` dan `npm audit --omit=dev`: 0 kerentanan (v1.8.0). CI
menggagalkan build bila dependensi produksi punya kerentanan.

## Dokumen terkait

- [CHANGELOG.md](CHANGELOG.md) — perubahan per versi.
- [ANALISA-v1.8.0.md](ANALISA-v1.8.0.md) — butir v1.8.0 untuk repository ini.
- [ANALISA-v1.7.0.md](ANALISA-v1.7.0.md) — temuan audit untuk repository ini.
- [KRITIK-UI-UX.md](KRITIK-UI-UX.md) — telaah alur, keadaan error, dan
  aksesibilitas.

## Lisensi

[MIT](LICENSE)
