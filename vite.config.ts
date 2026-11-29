import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// Port API hanya dari environment (FIM_API_PORT, default 8080). File
// config backend sengaja tidak dibaca: isinya secret produksi.
function resolveApiPort(env: Record<string, string>): number {
  const override = env.FIM_API_PORT
  if (override && /^\d+$/.test(override)) return Number(override)
  return 8080
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const apiPort = resolveApiPort(env)

  return {
    plugins: [react(), tailwindcss()],
    server: {
      port: 3000,
      strictPort: true,
      proxy: {
        '/api': {
          target: `http://127.0.0.1:${apiPort}`,
          // Host asli (localhost:3000) diteruskan, sama seperti Nginx di
          // produksi (proxy_set_header Host $host). Dengan changeOrigin,
          // Host menjadi 127.0.0.1:8080 sehingga pemeriksaan same-origin
          // backend menolak setiap POST dari dev server (403).
          changeOrigin: false,
        },
      },
    },
  }
})
