# Analisa FIM v1.8.0 (frontend)

Analisis lengkap ada di repository backend: `ANALISA-v1.8.0.md`.

Butir yang menyentuh repository ini:

| Butir | Isi | Status |
| --- | --- | --- |
| A-02 | Penanda "status verifikasi tidak diketahui" di Dashboard bila `GET /dashboard/status` gagal | Diusulkan |
| A-03 | Huruf minimal 12 px untuk isi tabel dan teks bantuan | Menunggu keputusan |
| A-04 | Kartu Audit Trail di bawah breakpoint `md` | Menunggu keputusan |
| B-05 | Workflow CI: `npm ci`, lint, build, test, `npm audit --omit=dev` | Diusulkan |
| B-06 | Vitest + Testing Library: `errors.ts`, `PanelError`, `LiveUptime` | Diusulkan |
| B-15 | `.gitignore` untuk `.env` | Sudah tertutup (`.gitignore:14-17`); tidak diubah |
| B-16 | Penanda bahwa produksi menyajikan dasbor lewat PM2 `:3001` | Diusulkan (README) |
| B-17 | Hapus `ReleaseResult`, `FormatLang`, `UserRole`; `ApiErrorInfo` tetap sebagai tipe publik | Diusulkan |
| B-18 | `npm audit fix` dev atau catatan dev-only | Menunggu keputusan |
| B-19 | `Dockerfile` dasbor untuk compose lokal | Menunggu keputusan |
