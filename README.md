# FIM Frontend

**Versi 1.7.0** (`package.json`; sama dengan rilis backend).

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

## Pengembangan

Butuh backend FIM yang berjalan (lihat README backend; untuk HTTP lokal
jalankan backend dengan `FIM_COOKIE_SECURE=0`).

```bash
npm ci
cp .env.example .env          # FIM_API_PORT=8080
npm run dev
```

Windows PowerShell:

```powershell
npm.cmd ci
Copy-Item .env.example .env
npm.cmd run dev
```

Dasbor terbuka di `http://localhost:3000`. Vite mem-proxy `/api` ke
`http://127.0.0.1:<FIM_API_PORT>`. `strictPort` aktif: bila port 3000
terpakai, dev server gagal start alih-alih pindah port.

## Build produksi

```bash
npm ci
npm run lint
npm run build        # tsc -b && vite build → dist/
npm run preview      # pratinjau lokal di port 4173
```

`dist/` tidak di-commit. Sajikan isinya sebagai berkas statis, mis.:

```bash
pm2 serve dist/ 3001 --name fim-dashboard --spa
```

Dasbor dan API wajib berada di **satu origin** di balik reverse proxy
(`/` → dasbor, `/api/` → backend `127.0.0.1:8080`), agar cookie sesi
berlaku tanpa CORS. Contoh konfigurasi Nginx ada di README backend
(bagian *Reverse proxy*); `proxy_buffering off` di `/api/` wajib untuk
SSE.

## Halaman

| Rute | Isi |
| --- | --- |
| `/secure-gate` | Login, dan setup Super Admin pertama bila belum ada |
| `/dashboard` | Ringkasan berkas/anomali/karantina, grafik performa siklus, aktivitas terbaru, daftar karantina, verifikasi terjadwal terakhir |
| `/audit-trail` | Ledger dengan pencarian dan filter aksi, detail blok, verifikasi rantai, ekspor JSON |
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
- Pesan error tidak menampilkan teks mentah dari server.
- Pembaruan realtime memakai SSE (`/api/v1/events`) dengan reconnect
  backoff hingga 15 detik; polling hanya berjalan saat SSE terputus.

## Keamanan dependensi

`npm audit --omit=dev`: 0 kerentanan pada dependensi produksi.
`npm audit` melaporkan 9 temuan moderate yang semuanya dev-only, berasal
dari `minimatch` di rantai ESLint; tidak ikut dalam `dist/`.

## Dokumen terkait

- [ANALISA-v1.7.0.md](ANALISA-v1.7.0.md) — temuan audit untuk repository ini.
- [KRITIK-UI-UX.md](KRITIK-UI-UX.md) — telaah alur, keadaan error, dan
  aksesibilitas.

## Lisensi

[MIT](LICENSE)
