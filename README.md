# FIM-IPL Frontend

**Versi: 1.4.0** (sama dengan rilis backend; `package.json`).

Dashboard React + TypeScript + Vite untuk mengoperasikan FIM-IPL Backend.
Repository ini mandiri: frontend dapat di-clone dan dijalankan tanpa file
dokumentasi atau folder lokal dari project lain. Satu-satunya yang dibaca
dari luar repo saat dev hanyalah `FIM_API_PORT` dari environment.

## Versi yang dipakai

| Komponen | Versi |
| --- | --- |
| Node.js | ≥ 22.12.0 (LTS 22 atau lebih baru; produksi terverifikasi 24.22.2; lihat `.nvmrc`) |
| React / React DOM | 19.2.6 |
| Vite | 8.0.12 |
| TypeScript | 6.0.2 |
| Tailwind CSS / `@tailwindcss/vite` | 4.3.0 |
| react-router-dom | 7.15.1 |
| recharts | 3.8.1 |
| axios | 1.16.1 |

## Requirements

- Node.js ≥ 22.12.0 (lihat tabel versi di atas).
- FIM-IPL Backend yang sudah berjalan.
- Browser modern dengan JavaScript aktif.

## Standalone Development

Install dependency dan salin konfigurasi proxy:

```bash
npm ci
cp .env.example .env
```

Atur port API backend di `.env`:

```text
FIM_API_PORT=8080
```

Jalankan:

```bash
npm run dev -- --host localhost
```

Windows PowerShell memakai `npm.cmd`:

```powershell
npm.cmd ci
Copy-Item .env.example .env
npm.cmd run dev -- --host localhost
```

Dashboard tersedia di `http://localhost:3000`. Semua request `/api` diproxy
ke `http://127.0.0.1:<FIM_API_PORT>`. Dev server memakai `strictPort: true`,
jadi bila port 3000 sudah terpakai, dev gagal start (bukan pindah port
diam-diam).

Jika backend berjalan di host lain, ubah `FIM_API_PORT` hanya untuk port lokal;
untuk host berbeda, sesuaikan target proxy di `vite.config.ts` dan gunakan
CORS allowlist backend.

## Production Build

```bash
npm ci
npm run lint
npm run build
npm run preview
```

`npm run preview` memakai port default Vite 4173, bukan 3000.

Deploy isi `dist/` ke Nginx, Caddy, atau web server statis. Reverse proxy API
ke backend sebaiknya memakai HTTPS dan hanya meneruskan endpoint yang memang
diperlukan.

### Deployment produksi (PM2 + Nginx, seperti di TPQ Al-Fawwaz)

Frontend produksi dijalankan sebagai static server PM2 (`pm2 serve dist/
--port 3001`, aplikasi `fim-dashboard`) di belakang Nginx port 3100, dalam
satu origin yang sama dengan API agar cookie sesi tidak butuh CORS:

```nginx
location / {
    proxy_pass http://127.0.0.1:3001;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $remote_addr;  # TIMPA, jangan append
}
location /api/ {
    proxy_pass http://127.0.0.1:8080;
    proxy_http_version 1.1;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $remote_addr;  # TIMPA, jangan append
    proxy_buffering off;   # wajib untuk SSE /api/v1/events
    proxy_cache off;
    proxy_read_timeout 3600s;
    proxy_send_timeout 3600s;
}
```

`CF-Connecting-IP` diteruskan Nginx apa adanya dan dipakai backend sebagai
IP klien bila `FIM_TRUST_PROXY=1` (lihat README backend); jangan menimpa
atau menghapusnya.

HTTPS ditangani Cloudflare di depan Nginx. `dist/` tidak di-commit
(di-`gitignore`); yang di-deploy adalah hasil `npm run build` di server.

## Halaman dan Fungsi

- **Dashboard:** kondisi baseline, jumlah file, anomali, karantina, performa
  scan, status agent, dan status koneksi realtime.
- **Audit Trail:** pencarian, filter aksi, pagination, detail block, export,
  verifikasi chain, dan release karantina yang tercatat.
- **Settings:** monitoring, maintenance, baseline, Telegram, backup, dan akun
  Auditor.
- **System:** versi, OS, worker, interval, watch path, dan postur sistem.

## Login dan API

Frontend memakai cookie sesi HttpOnly untuk REST API dan SSE (sejak v1.1.0).
Endpoint login default:

```text
POST /api/v1/secure-gate
```

Login tidak mengembalikan token apa pun di body JSON: server menulis cookie
`fim_session` (`Path=/api/v1`, `HttpOnly`, `SameSite=Lax`, `Secure` di
produksi). Sesi dipulihkan setelah refresh lewat `GET /api/v1/auth/me`, dan
diakhiri lewat `POST /api/v1/auth/logout`. Header `Authorization: Bearer`
tidak lagi diterima oleh backend. Versi aplikasi di footer login diambil
dari `GET /api/v1/healthz` (publik), bukan hardcode. Bila login dibatasi
rate limit (429), halaman menampilkan "Terlalu banyak percobaan masuk. Coba
lagi setelah 60 detik." — bukan pesan mentah server.

Login path frontend meng-hardcode `/secure-gate` (lihat `src/lib/api.ts`):
bila `login_path` backend diubah, login dashboard rusak kecuali frontend
ikut diubah.

Frontend tidak menerima kembali token bot Telegram. Semua perubahan konfigurasi
dan hak akses tetap divalidasi ulang oleh backend; disable button di frontend
bukan pengganti RBAC server.

## Security Notes

- Tidak ada token di `localStorage` (kecuali preferensi bahasa `fim_lang`,
  yang bukan kredensial). Sisa token dari versi lama dihapus otomatis saat
  aplikasi pertama kali dibuka setelah update.
- Cookie memakai `HttpOnly`, `SameSite=Lax`, dan `Secure` di produksi
  (`FIM_COOKIE_SECURE=1`); untuk dev HTTP lokal, backend dijalankan dengan
  `FIM_COOKIE_SECURE=0`.
- Frontend dan API harus satu origin (proxy yang sama); tidak ada skema
  lintas origin untuk dashboard. Bila sengaja memakai host berbeda,
  daftarkan origin dashboard di `allowed_origins` backend — tetapi
  deployment yang didukung adalah satu origin lewat proxy.
- Rate limit login backend: 10 percobaan/menit per IP (umum: 60/menit per
  IP, kecuali SSE).
- Host dashboard sebaiknya berbeda dari origin WordPress yang dipantau.
- Jika attacker menjadi `root` atau user service FIM, frontend tidak dapat
  membatasi dampaknya. Isolasi OS dan secret management adalah tanggung jawab
  deployment backend.

## Text and UX Principles

- Bahasa Indonesia menjadi default; English tersedia lewat language toggle.
- Copy berorientasi operator: menjelaskan apa yang terjadi dan langkah berikutnya.
- Tidak memakai klaim seperti "100% aman" atau "tidak dapat ditembus".
- Status kosong, error, loading, dan fallback realtime dijelaskan secara nyata.
- SSE menjadi jalur utama; bila SSE terputus, dasbor memuat ulang data
  ringkasan setiap 20 detik sampai SSE tersambung lagi (reconnect dengan
  backoff, maks. 15 detik).

## Troubleshooting

### Dashboard kosong atau terus loading

1. Cek backend: `curl http://127.0.0.1:8080/api/v1/healthz`.
2. Pastikan `FIM_API_PORT` sesuai port backend.
3. Pastikan login path backend adalah `/api/v1/secure-gate`.
4. Jalankan `npm ci` ulang bila dependency native Vite berasal dari OS berbeda.

### Error native Vite/Rolldown

Hapus `node_modules` dan install ulang pada OS yang sedang digunakan:

```bash
rm -rf node_modules
npm ci
```

Jangan memakai `node_modules` Windows dari WSL/Linux atau sebaliknya.

## Perubahan v1.4.0

- Versi footer login diambil dari `GET /api/v1/healthz`, bukan hardcode
  (sebelumnya tertulis v1.1.0 saat aplikasi sudah v1.3.0); `package.json`
  disamakan ke 1.4.0 dan ditambah `engines` Node ≥ 22.12.0 + `.nvmrc`.
- Teks UI diperketat agar sesuai perilaku backend: "Berkas aman" menjadi
  "Berkas sesuai baseline" (sistem membandingkan hash, bukan mengklasifikasi
  malware); klaim "tidak dapat diubah" pada ledger diganti penjelasan
  verifikasi + keharusan menyimpan salinan ekspor di luar server; karantina
  ditulis dengan syarat platform (chmod 000 di Linux, ReadOnly di Windows);
  label "Realtime/LIVE" menjadi "Pembaruan dasbor/SSE aktif".
- Error login dipetakan dari status HTTP: 429 menampilkan pesan Indonesia
  dengan jeda 60 detik, bukan pesan mentah server. Pesan error memakai
  `role="alert"` dan input memakai `aria-invalid`/`aria-describedby`.
- `vite.config.ts` tidak lagi membaca `config.json` backend (berisi secret);
  port API hanya dari `FIM_API_PORT` (default 8080).

## License and Scope

Project ini ditujukan untuk implementasi dan evaluasi FIM-IPL. Script simulasi
serangan harus dijalankan hanya pada direktori uji yang Anda miliki. Jangan
menjalankan payload atau generator pada web production tanpa backup dan
maintenance window.
