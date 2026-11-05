import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// Port API hanya dari environment (FIM_API_PORT, default 8080). Sebelum
// v1.4.0, file ini membaca ../backend/data/config.json untuk mengambil
// server_port — file itu berisi secret produksi dan path-nya tidak pernah
// benar di checkout mandiri (direktori sibling bernama backend-ipl, bukan
// backend), sehingga pembacaan itu selalu gagal diam-diam.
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
          changeOrigin: true,
        },
      },
    },
  }
})
