# Kritik UI/UX FIM

Telaah tertulis atas lima halaman dasbor (Login, Dashboard, Audit Trail,
Settings, System) dari kode `src/pages` dan `src/components`.

## Status (v1.8.0)

Usulan yang tidak mengubah tema, warna, maupun tata letak sudah
dikerjakan memakai komponen dan token yang ada:

| ID | Status | Implementasi |
| --- | --- | --- |
| U-01, U-10 | Selesai | `src/lib/errors.ts` memetakan field `code` dari backend ke pesan i18n |
| U-02 | Selesai | Notice "sesi berakhir" di halaman login (`auth.tsx`, `LoginPage.tsx`) |
| U-03 | Selesai | Pesan 429 membaca header `Retry-After` |
| U-05 | Selesai | Petunjuk 8–72 karakter di mode setup |
| U-06 | Selesai | `PanelError` per panel di Dashboard dan tabel Audit Trail; sejak v1.8.0 juga penanda "status tidak diketahui" pada *Terakhir diverifikasi* |
| U-07 | Selesai | `NextScanCountdown` berdetak sendiri; halaman tidak dirender ulang tiap detik |
| U-09 | Selesai | Tombol "Verifikasi baseline" di Audit Trail |
| U-11 | Selesai | Toast saat clipboard tidak tersedia |
| U-12 | Selesai | `LiveUptime` di halaman System |
| U-04 | Selesai (v1.8.0, disetujui) | Isi tabel, teks bantuan, notice, dan baris detail 12 px; label uppercase, tombol, badge, dan sidebar tetap |
| U-08 | Ditunda (keputusan v1.8.0) | Tata letak kartu di ponsel = mengubah tata letak |

Prioritas: **P1** menyesatkan operator pada situasi keamanan, **P2**
menghambat operator memperbaiki masalah sendiri, **P3** penyempurnaan.

## Yang sudah baik

- Status sesi diverifikasi ke server sebelum rute terproteksi dirender
  (`App.tsx`, `ProtectedRoute`), jadi tidak ada kedipan halaman login
  bagi sesi yang valid.
- Login memetakan status HTTP ke pesan yang jelas: 429, 401, 403 setup,
  400 setup (`LoginPage.tsx:118-131`).
- Audit Trail membedakan "verifikasi gagal dijalankan" dari "rantai
  rusak" (`AuditTrailPage.tsx:139-142`), dan keadaan kosong membedakan
  "ledger kosong" dari "tidak ada yang cocok dengan filter"
  (`AuditTrailPage.tsx:455-461`).
- Auditor melihat banner read-only dan semua kontrol mutasi dinonaktifkan
  (`SettingsPage.tsx:376`, `:458-613`); kolom Telegram yang dikelola
  environment juga dinonaktifkan dengan penjelasan (`:632-665`).
- `ConfirmDialog` punya focus trap, Escape, dan mengunci scroll
  (`ui.tsx:320-355`); toast error memakai `role="alert"`.
- Atribut `lang` dokumen mengikuti bahasa yang dipilih (`i18n.tsx:957`).
- Tabel lebar dibungkus `overflow-x-auto` sehingga tidak merusak layout
  di layar sempit.

## Lintas halaman

**U-01 · P2 · Pesan error Settings selalu generik**
- Lokasi: `src/lib/format.ts:121-130` (`errorMessage` mengabaikan
  error), dipakai lima kali di `SettingsPage.tsx:138-269`.
- Masalah: backend mengembalikan alasan yang bisa ditindaklanjuti —
  watch path tidak ada (400), interval di luar 30–86400 (400), Telegram
  dikelola `fim.env` (400), scan sedang berjalan (409), Origin ditolak
  (403), rate limit (429) — tetapi operator hanya melihat "Gagal
  menyimpan pengaturan". Ia tidak tahu apa yang harus diperbaiki.
- Usulan: petakan status HTTP ke kunci i18n seperti di LoginPage. Untuk
  membedakan beberapa alasan 400, backend perlu menambah field `code`
  yang stabil di respons error (perubahan API, butuh persetujuan).

**U-02 · P2 · Sesi berakhir tanpa penjelasan**
- Lokasi: `src/lib/api.ts:19-30`, `src/lib/auth.tsx:66`.
- Masalah: 401 di tengah pemakaian (token kedaluwarsa 24 jam, logout di
  tab lain, kredensial diganti) langsung melempar ke halaman login tanpa
  pesan. Operator bisa mengira terjadi galat atau serangan.
- Usulan: halaman login menampilkan "Sesi berakhir, silakan masuk lagi"
  bila dibuka akibat 401.

**U-03 · P2 · Rate limit di luar Login tidak dijelaskan**
- Masalah: 429 di Dashboard/Settings/Audit Trail jatuh ke pesan generik
  atau keadaan kosong. Backend mengirim `Retry-After: 60`.
- Usulan: satu pesan bersama "Terlalu banyak permintaan, coba lagi dalam
  N detik" yang membaca `Retry-After`.

**U-04 · P3 · Teks sangat kecil**
- Bukti: 125 pemakaian `text-[9px]`/`text-[10px]`/`text-[11px]`, termasuk
  isi tabel Audit Trail (`AuditTrailPage.tsx:374`, 11 px) dan tabel di
  Settings (`SettingsPage.tsx:797`, 10 px).
- Dampak: hash, path, dan waktu — data utama produk ini — sulit dibaca,
  terutama di layar laptop dengan skala 100%.
- Usulan: batas bawah 12 px untuk isi tabel dan teks bantuan.

## Login

**U-05 · P3 · Syarat password baru terlihat setelah gagal**
- Lokasi: `LoginPage.tsx:125` (`login.pwdRange` hanya muncul saat 400).
- Usulan: tampilkan syarat 8–72 karakter di bawah kolom password pada
  mode setup sebelum dikirim.

## Dashboard

**U-06 · P1 · Data yang gagal dimuat tampil sebagai "kosong"**
- Lokasi: `DashboardPage.tsx:191-226`.
- Masalah: enam request berjalan lewat `Promise.allSettled`, tetapi hanya
  kegagalan `getStats` yang menampilkan error. Bila
  `getQuarantinedList`, `getBlocks`, atau `getMetrics` gagal, panel
  terkait menampilkan keadaan kosong — mis. "Tidak ada berkas
  dikarantina" — padahal datanya tidak terbaca. Pada produk keamanan,
  "kosong" dan "tidak diketahui" harus berbeda.
- Usulan: setiap panel punya keadaan error sendiri ("Gagal memuat — coba
  lagi") yang terpisah dari keadaan kosong.

**U-07 · P3 · Seluruh halaman dirender ulang setiap detik**
- Lokasi: `DashboardPage.tsx:238-241` (`setNow` tiap 1 detik di komponen
  ±1.000 baris yang memuat grafik recharts).
- Dampak: tidak terlihat, tetapi membuang CPU di perangkat lemah dan
  membuat hover tooltip grafik bisa tersentak.
- Usulan: pindahkan hitung mundur ke komponen kecil tersendiri. Tidak
  mengubah tampilan.

## Audit Trail

**U-08 · P3 · Tabel tidak dirancang untuk layar sempit**
- Lokasi: `AuditTrailPage.tsx:373-374` (`min-w-[820px]`).
- Masalah: di ponsel, tabel hanya bisa digeser horizontal; kolom aksi dan
  path tidak terlihat bersamaan.
- Usulan: tampilan kartu per blok di bawah breakpoint `md`.

**U-09 · P3 · Verifikasi digest baseline tidak bisa dijalankan manual**
- Masalah: backend menyediakan `GET /api/v1/ledger/verify-baseline`,
  tetapi UI hanya menampilkan hasil verifikasi terjadwal (`last_verified`
  di Dashboard). Setelah rebuild baseline, operator harus menunggu sampai
  satu jam untuk melihat status "cocok".
- Usulan: tombol "Verifikasi baseline" di samping "Verifikasi rantai".

## Settings

**U-10 · P2** — lihat U-01; halaman inilah yang paling terdampak karena
semua validasi server ada di sini.

## System

**U-11 · P3 · Salin info gagal tanpa umpan balik**
- Lokasi: `SystemPage.tsx:77-80` (catch kosong saat clipboard tidak
  tersedia, mis. HTTP non-localhost).
- Usulan: toast "Tidak dapat menyalin" seperti toast sukses.

**U-12 · P3 · Uptime tidak bergerak**
- Lokasi: `SystemPage.tsx:39-55` — data dimuat sekali.
- Usulan: hitung uptime dari `started_at` di sisi klien atau tampilkan
  "per <jam muat>".

## Ringkasan keputusan

| ID | Prioritas | Butuh perubahan API | Menyentuh tampilan |
| --- | --- | --- | --- |
| U-06 | P1 | tidak | ya (keadaan error per panel) |
| U-01/U-10 | P2 | sebagian (`code` di error) | ya (teks pesan) |
| U-02 | P2 | tidak | ya (notice login) |
| U-03 | P2 | tidak | ya (teks pesan) |
| U-04 | P3 | tidak | ya (ukuran huruf) |
| U-05, U-08, U-09, U-11, U-12 | P3 | tidak | ya |
| U-07 | P3 | tidak | tidak |
