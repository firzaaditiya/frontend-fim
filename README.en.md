# FIM Frontend

[Bahasa Indonesia](README.md)

**Version 1.7.1** (`package.json`; matches the backend release). The
application version is shown only on the System page after sign-in.

Web dashboard for FIM (File Integrity Monitoring): watch scan status,
review the ledger, manage quarantine and configure the daemon. The backend
lives in a separate repository:
[firzaaditiya/backend-fim](https://github.com/firzaaditiya/backend-fim).

## Versions

The ranges in `package.json` start at the versions locked in
`package-lock.json`; `npm ci` installs exactly these.

| Component | Version |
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

## Development

Fastest on Windows — backend and dashboard together, from the backend
repository (both repositories side by side):

```powershell
cd ..\backend-fim
powershell -ExecutionPolicy Bypass -File scripts\demo.ps1
```

The full demo guide is in the backend: `docs/DEMO.en.md`. Manual steps:

1. Start the local backend from the backend repository — one command, all
   data in `.run/`:

   ```bash
   scripts/dev.sh                                            # Linux/macOS
   powershell -ExecutionPolicy Bypass -File scripts\dev.ps1  # Windows
   ```

2. Start the dashboard:

   ```bash
   npm ci
   cp .env.example .env          # FIM_API_PORT=8080
   npm run dev
   ```

   Windows PowerShell: `npm.cmd ci`, `Copy-Item .env.example .env`,
   `npm.cmd run dev`.

3. Open `http://localhost:3000`, choose **First admin setup**, sign in,
   then in Settings run **Initialize baseline** and **Start monitoring**.

Vite proxies `/api` to `http://127.0.0.1:<FIM_API_PORT>` and forwards the
original `Host` header (as Nginx does in production), so the backend's
same-origin check accepts requests from the dev server. `strictPort` is
on: if port 3000 is taken, the dev server fails instead of moving to
another port.

## Production build

```bash
npm ci
npm run lint
npm run build        # tsc -b && vite build → dist/
npm run preview      # local preview on port 4173
```

`dist/` is not committed. In production, Nginx serves `dist/` directly as
static files (no Node on the server) and forwards `/api/` to the backend
at `127.0.0.1:8080`, so dashboard and API share **one origin** and the
session cookie works without CORS. Ready-made config:
`deploy/nginx/fim.conf` in the backend repository; full steps for an
Ubuntu VPS: `docs/DEPLOY.en.md` in the backend repository.
`proxy_buffering off` in `/api/` is required for SSE, and HTTPS is
required because the session cookie is `Secure`.

## Pages

| Route | Contents |
| --- | --- |
| `/secure-gate` | Sign-in, and first Super Admin setup when none exists |
| `/dashboard` | File/anomaly/quarantine summary, per-cycle performance chart, recent activity, quarantine list, last scheduled verification |
| `/audit-trail` | Ledger with search and action filter, block details, chain and baseline digest verification, JSON export |
| `/settings` | Monitoring, baseline, maintenance, watch paths and exclusions, Telegram, backup webhook, Auditor account |
| `/system` | Version, OS, Go, uptime, quarantine mode, watch paths |

Indonesian and English are available (`src/lib/i18n.tsx`); the choice is
stored in `localStorage` as `fim_lang`.

## Session and security

- Sign-in is `POST /api/v1/secure-gate` (path hardcoded in
  `src/lib/api.ts`, `App.tsx`, `Layout.tsx`). The server writes the
  HttpOnly cookie `fim_session`; JavaScript never sees the token.
- The session is restored after a refresh through `GET /api/v1/auth/me`
  and ended through `POST /api/v1/auth/logout`, which also revokes the
  token on the server.
- A 401 outside `/auth/*` triggers a local logout and returns to the
  sign-in page.
- No token in `localStorage`; leftovers from old versions are removed when
  the app opens.
- Controls disabled for an Auditor are a convenience only; the backend
  enforces all authorisation.
- Error messages never show raw server text: `src/lib/errors.ts` maps the
  backend `code` field to an i18n message, then to a status class (server
  unreachable, 429 with `Retry-After`, 403, 5xx).
- A panel that fails to load shows "Failed to load data" with a retry
  button — never an empty state.
- A session rejected by the server (401) returns the user to the sign-in
  page with a "session ended" notice.
- Live updates use SSE (`/api/v1/events`) with reconnect backoff up to 15
  seconds; polling runs only while SSE is disconnected.

## Dependency security

`npm audit --omit=dev`: 0 vulnerabilities in production dependencies.
`npm audit` reports 9 moderate findings, all dev-only, from `minimatch` in
the ESLint chain; none of it ends up in `dist/`.

## Related documents (Indonesian)

- [ANALISA-v1.7.0.md](ANALISA-v1.7.0.md) — audit findings for this
  repository.
- [KRITIK-UI-UX.md](KRITIK-UI-UX.md) — review of flows, error states and
  accessibility.

## License

[MIT](LICENSE)
