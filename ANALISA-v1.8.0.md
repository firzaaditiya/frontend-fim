# Analisa FIM v1.8.0 (frontend)

Analisis lengkap, perubahan per butir, dan hasil gerbang rilis ada di
repository backend: `ANALISA-v1.8.0.md`.

Butir yang menyentuh repository ini:

| Butir | Isi | Status |
| --- | --- | --- |
| A-02 | Penanda "Status tidak diketahui" di Dashboard bila `GET /dashboard/status` gagal | Selesai |
| A-03 | Huruf 12 px untuk isi tabel dan teks bantuan (disetujui) | Selesai |
| A-04 | Kartu Audit Trail di bawah breakpoint `md` | Ditunda (keputusan) |
| B-05 | Workflow CI: `npm ci`, lint, test, build, `npm audit --omit=dev` | Selesai, hijau |
| B-06 | Vitest + Testing Library: `errors.ts`, `PanelError`, `LiveUptime` (25 tes) | Selesai |
| B-15 | `.gitignore` untuk `.env` | Sudah tertutup sebelumnya (`.gitignore:14-17`) |
| B-16 | Penanda bahwa produksi menyajikan dasbor lewat PM2 `:3001` | Selesai (README) |
| B-17 | `export` dihapus dari `ReleaseResult`, `FormatLang`, `UserRole`; `ApiErrorInfo` tetap publik | Selesai |
| B-18 | `npm audit fix` (rantai ESLint); `npm audit` = 0 | Selesai |
| B-19 | `Dockerfile` dasbor untuk compose lokal | Selesai |
