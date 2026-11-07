# FIM-IPL Frontend

**Versi: 1.6.0** (sama dengan rilis backend; `package.json`).

Dashboard React + TypeScript + Vite untuk mengoperasikan FIM-IPL Backend.
Repository ini mandiri: frontend dapat di-clone dan dijalankan tanpa file
dokumentasi atau folder lokal dari project lain. Satu-satunya yang dibaca
dari luar repo saat dev hanyalah `FIM_API_PORT` dari environment.

## Versi yang dipakai

| Komponen | Versi |
| --- | --- |
| Node.js | ≥ 22.12.0 (LTS 22 atau lebih baru; produksi terverifikasi 24.22.2; lihat `.nvmrc`) |
| React / React DOM | 19.2.6 |
| Vite | 8.3.6 |
| TypeScript | 6.0.3 |
| Tailwind CSS / `@tailwindcss/vite` | 4.3.0 |
| react-router-dom | 7.18.5 |
| recharts | 3.8.1 |
| axios | 1.21.0 |
| lucide-react | 1.16.0 |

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
ke backend sebaiknya memakai HTTPS; seluruh API berada di balik path `/api/`
— jangan expose port backend langsung.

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
  scan, status agent, dan status koneksi realtime. "Agent" di UI berarti
  daemon pemindai FIM-IPL. Definisi angka (sama dengan README backend):
  `safe_files` = berkas baseline yang saat ini tidak dikarantina (bukan
  bukti bersih); `total_anomalies` = jumlah kumulatif blok anomali
  sepanjang waktu, kecuali `RELEASED`; bar "Kesehatan integritas" hanya
  menunjukkan 100% (hijau) bila tidak ada satu pun berkas dikarantina —
  satu berkas dikarantina saja sudah merah, dan persentasenya memakai
  floor agar 3900/3901 tampil 99%, bukan 100%. Bila backend tidak
  terjangkau, angka tampil sebagai "—", bukan 0.
- **Audit Trail:** pencarian, filter aksi (termasuk `MODE_CHANGED` sejak
  v1.5.0 dan `QUARANTINE_BREACH` sejak v1.6.0, serta delapan aksi
  administratif sejak v1.6.0 — `BASELINE_INIT`, `BASELINE_UPDATE`,
  `MONITORING_START`, `MONITORING_STOP`, `MAINTENANCE_ON`,
  `MAINTENANCE_OFF`, `SETTINGS_CHANGED`, `AUDITOR_SET`), pagination,
  detail block (dengan mode lama/baru pada block `MODE_CHANGED` dan
  pelaku + keterangan pada blok administratif), export, verifikasi chain,
  dan release karantina yang tercatat. Verifikasi yang gagal dijalankan (backend tidak terjangkau)
  ditampilkan terpisah sebagai "Verifikasi gagal dijalankan" — bukan
  sebagai rantai rusak.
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
diakhiri lewat `POST /api/v1/auth/logout` — sejak v1.5.0 logout juga
mencabut sesi itu di sisi server, bukan hanya menghapus cookie. Header
`Authorization: Bearer` tidak lagi diterima oleh backend. Versi aplikasi
di footer login diambil dari `GET /api/v1/healthz` (publik), bukan
hardcode: di layar besar versi tampil di panel hero, di layar kecil di
bawah kartu login (sejak v1.5.0); sidebar dan footer dasbor memakai sumber
yang sama. Bila login dibatasi rate limit (429), halaman menampilkan
"Terlalu banyak percobaan masuk. Coba lagi setelah 60 detik." — bukan
pesan mentah server.

Login path frontend meng-hardcode `/secure-gate` (lihat `src/lib/api.ts`):
bila `login_path` backend diubah, login dashboard rusak kecuali frontend
ikut diubah.

Frontend tidak menerima kembali token bot Telegram. Semua perubahan konfigurasi
dan hak akses tetap divalidasi ulang oleh backend; disable button di frontend
bukan pengganti RBAC server.

## Security Notes

- Tidak ada token di `localStorage` (kecuali preferensi bahasa `fim_lang`,
  yang bukan kredensial). Sisa token dari versi lama dihapus otomatis
  setiap kali aplikasi dibuka.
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

## Keamanan dependensi

`npm audit` per rilis v1.5.0 (2026-11-05, di server produksi): dependensi
produksi **0 vulnerability** (`npm audit --omit=dev`). Sisa 10 moderate
semuanya dev-only (rantai eslint/typescript-eslint) dengan satu akar:
minimatch < 11.0.1 (CVE-2026-118764, DoS lewat glob pattern) — perbaikannya
menunggu rilis eslint/typescript-eslint yang memakai minimatch 11, dan
saran `npm audit fix --force` adalah downgrade eslint 10 ke 9, jadi tidak
diambil. Exploit-nya butuh pola glob dari penyerang; ESLint hanya memproses
pola dari konfigurasi proyek sendiri. `npm audit fix` (tanpa `--force`)
sebelumnya menaikkan axios 1.16.1 → 1.21.0, vite 8.0.13 → 8.3.6, dan
react-router 7.15.1 → 7.18.5, sehingga 5 high + 1 low + 2 moderate
tertutup.

- Bahasa Indonesia menjadi default; English tersedia lewat language toggle.
- Copy berorientasi operator: menjelaskan apa yang terjadi dan langkah berikutnya.
- Tidak memakai klaim seperti "100% aman" atau "tidak dapat ditembus".
- Status kosong, error, loading, dan fallback polling (20 detik) dijelaskan
  secara nyata.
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

### Login berputar ke halaman masuk (loop 401)

Sesi kedaluwarsa atau dicabut (mis. setelah logout di tab lain). Login
ulang. Bila loop terjadi segera setelah login berhasil, periksa apakah
cookie `fim_session` tertahan: pastikan frontend dan API satu origin
(lihat contoh Nginx di atas) dan `FIM_COOKIE_SECURE` sesuai skema
(`1` untuk HTTPS, `0` hanya untuk dev HTTP lokal).

### Login ditolak 429

Terlalu banyak percobaan masuk: tunggu 60 detik (`Retry-After: 60` dari
backend). Jangan membanjiri endpoint dengan retry otomatis — limiter
login adalah 10 percobaan/menit per IP.

### Backend tidak terjangkau

Dasbor menampilkan "—" pada angka dan "Tidak dapat memuat ringkasan
sistem" (bukan angka 0). Cek `curl http://127.0.0.1:8080/api/v1/healthz`
dari server; bila gagal, periksa `systemctl status fim-ipl`.

### CORS / allowlist kosong

Bila dashboard dibuka dari origin berbeda dan backend menolak, periksa
`allowed_origins` di `config.json` atau `FIM_ALLOWED_ORIGINS`. Tanpa
allowlist, backend fail-closed: hanya same-origin yang lolos, dan
`allowed_origins` tidak bisa diubah dari dashboard.

### Salah port API

`FIM_API_PORT` di `.env` harus sama dengan port backend (`8080` di
produksi). Dev server memakai `strictPort: true`, jadi port 3000 yang
sudah terpakai membuat dev gagal start, bukan pindah port diam-diam.

## Perubahan v1.6.0

- Audit Trail dan Dashboard mendapat filter `QUARANTINE_BREACH` dengan
  nada merah; panel berkas dikarantina menandai MERAH bila izin berkas
  saat ini bukan 000.
- BlockDrawer menampilkan versi hash blok (v1/v2/v3), pelaku dan
  keterangan aksi admin, serta digest dan jumlah berkas baseline pada
  blok baseline.
- Pelepasan karantina dan baseline/update kini memakai dialog alasan
  wajib; Audit Trail mendapat filter delapan aksi admin.
- Settings mendapat kolom `exclude_globs`; Dashboard menampilkan jumlah
  berkas dikecualikan dan baris "Terakhir diverifikasi".
- Input Telegram yang bersumber dari environment dinonaktifkan beserta
  catatannya; perubahan Telegram lewat API ditolak bila bersumber env.
- `package.json` disamakan ke 1.6.0.

## Perubahan v1.5.0

- Versi sidebar dan footer dasbor diambil dari `GET /api/v1/healthz`,
  bukan hardcode (sebelumnya tertulis v1.0.0 saat aplikasi sudah v1.4.0);
  versi juga tampil di bawah kartu login pada layar kecil.
- axios 1.16.1 → 1.21.0 dan vite 8.0.13 → 8.3.6; react-router 7.15.1 →
  7.18.5 via `npm audit fix`. Dependensi produksi: 0 vulnerability
  (`npm audit --omit=dev`); sisa 10 moderate dev-only (lihat
  §Keamanan dependensi).
- Bar "Kesehatan integritas" kini terdefinisi: 100% (hijau) hanya bila
  tidak ada berkas dikarantina; bila ada, persentase memakai floor dan
  warnanya merah.
- Verifikasi ledger yang gagal dijalankan tidak lagi ditampilkan sebagai
  rantai rusak; ada state `verifyError` terpisah di Dashboard dan Audit
  Trail.
- Pesan error tidak lagi memakai string mentah server
  (`errorMessage` kini hanya mengembalikan fallback berbahasa pengguna);
  error login setup dipetakan dari status HTTP saja.
- Angka yang tidak diketahui tampil sebagai "—", bukan 0 palsu; status
  monitoring/mode yang belum termuat juga "—".
- Teks login path menjelaskan keterkaitan hardcode (`/secure-gate`):
  mengubah `login_path` backend membuat login dashboard gagal.
- Audit Trail mendapat filter `MODE_CHANGED` dan detail block menampilkan
  mode lama/baru; Settings menolak nilai interval/worker di luar rentang
  dengan pesan (bukan dijepit diam-diam), `telegram_chat_id` dapat
  dikosongkan (backend kini memakai pointer), dan rebuild baseline yang
  ditolak 409 menampilkan jumlah berkas yang masih dikarantina.
- Audit Trail mendapat filter `QUARANTINE_BREACH` (nada merah) dan panel
  "Berkas dikarantina saat ini" menandai MERAH berkas yang `current_mode`-
  nya bukan 000 — ledger menyatakan terkarantina, tetapi di disk berkas
  sudah bisa dibaca/dijalankan lagi (v1.6.0, T-01).
- Dialog pelepasan karantina (Audit Trail dan Dashboard) dan dialog
  rebuild baseline (Settings) kini meminta alasan wajib 1–500 karakter
  yang tercatat di ledger (v1.6.0, T-03); tombol konfirmasi nonaktif
  selama kolom alasan kosong. Detail block menampilkan pelaku dan
  keterangan pada blok administratif, serta versi hash (v1/v2) tiap blok.
- Detail block menampilkan digest dan jumlah berkas baseline pada blok
  `BASELINE_INIT`/`BASELINE_UPDATE` (v1.6.0, T-04).
- Tab Pemindaian di Settings kini punya kolom pola pengecualian
  (`exclude_globs`, satu pola per baris; v1.6.0, T-05); baris "Siklus
  terakhir" di Dashboard menampilkan jumlah berkas yang dikecualikan
  pada siklus itu.
- Kartu Status Sistem menampilkan "Terakhir diverifikasi" (v1.6.0,
  T-06): waktu verifikasi terjadwal terakhir, status rantai, dan head
  block — dibaca dari `GET /dashboard/status`.
- Bila token/chat ID Telegram berasal dari environment (fim.env), kolom
  Telegram di Settings dinonaktifkan dengan catatan penjelasan (v1.6.0,
  T-07); penyimpanan pengaturan lain tetap berjalan (field Telegram
  tidak dikirim).
- Aksesibilitas: toast error memakai `role="alert"`, ConfirmDialog punya
  focus trap, tombol filter Audit Trail memakai `aria-pressed`, banner
  error memakai `role="alert"`.
- `package.json` disamakan ke 1.5.0; 16 key i18n yang mati dihapus;
  axios memakai timeout 30 detik (export ledger 120 detik).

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
