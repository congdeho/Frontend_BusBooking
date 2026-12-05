import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const proxyTarget = env.VITE_DEV_API_PROXY_TARGET
  if (!proxyTarget) throw new Error('Missing VITE_DEV_API_PROXY_TARGET in the environment')
  const configureProxy = (proxy) => {
    proxy.on('proxyReq', (proxyReq) => proxyReq.removeHeader('origin'))
  }

  return {
    plugins: [react()],
    define: { global: 'window' },
    server: {
      port: Number(env.VITE_DEV_PORT || 3000),
      proxy: {
        '/api': { target: proxyTarget, changeOrigin: true, secure: false, configure: configureProxy },
        '/ws': { target: proxyTarget, changeOrigin: true, secure: false, ws: true, configure: configureProxy },
      },
    }
  }
})
