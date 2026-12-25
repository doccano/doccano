import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

export default defineConfig(({ command, isPreview, mode }) => {
  const { API_URL: djangoUrl = 'http://127.0.0.1:8000' } = loadEnv(mode, process.cwd(), 'API_URL')
  // Keep the browser's host so Django can compare it with the Origin header for CSRF.
  const djangoProxy = { target: djangoUrl, changeOrigin: false }

  return {
    base: command === 'build' || isPreview ? '/static/react/' : '/',
    publicDir: false,
    devtools: { apply: 'serve' },
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
    server: {
      proxy:
        command === 'serve' && !isPreview
          ? {
              '/v1/': djangoProxy,
              '/social/': djangoProxy,
              '/media/': djangoProxy,
            }
          : undefined,
    },
    build: {
      outDir: fileURLToPath(new URL('../backend/client/react/dist', import.meta.url)),
      emptyOutDir: true,
    },
  }
})
