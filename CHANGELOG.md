# Changelog — FIM dashboard

Format: newest first. Dates are release dates (UTC+7).

## 1.8.0 — 2026-11-30

Final release of the v1 line. Theme, colours and layout are unchanged.

### Changed

- Dashboard: when the status request fails, *Last verified* shows
  "Status unknown" with a retry button instead of the previous result.
- Table contents, help text, notices and detail rows use 12 px instead of
  10–11 px. Uppercase labels, buttons, badges and the sidebar keep their
  size.
- ESLint toolchain updated; `npm audit` reports 0 (it was 9 moderate,
  dev-only).

### Added

- Vitest + Testing Library: `npm test` covers the API error mapping in
  both languages, `PanelError` and `LiveUptime`.
- GitHub Actions CI: lint, test, build and `npm audit --omit=dev`.
- Dockerfile for the local Docker setup in the backend repository.

### Removed

- Unused exports `ReleaseResult`, `FormatLang` and `UserRole` (the types
  stay, private to their modules).

## 1.7.1 — 2026-11-29

- The app version is no longer shown in the sidebar, footer or sign-in
  page (only on the System page after sign-in).
- Plainer, factual sign-in page text.

## 1.7.0 — 2026-11-29

- Product name FIM; error messages mapped from backend error codes;
  per-panel error states; session-expired notice; baseline verification
  button; live uptime.
