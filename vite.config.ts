import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'
import { execSync } from 'node:child_process'
import { defineConfig, loadEnv } from 'vite'

function gitSha(): string {
  if (process.env.GITHUB_SHA) return process.env.GITHUB_SHA.slice(0, 7)
  try {
    return execSync('git rev-parse --short HEAD', { encoding: 'utf8' }).trim()
  } catch {
    return 'dev'
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const base = env.VITE_BASE_PATH || '/leituras/'
  if (!process.env.VITE_APP_VERSION) {
    process.env.VITE_APP_VERSION = gitSha()
  }
  if (!process.env.VITE_APP_BUILD_TIME) {
    process.env.VITE_APP_BUILD_TIME = new Date().toISOString()
  }

  const outDir = process.env.VITE_BUILD_OUT_DIR || env.VITE_BUILD_OUT_DIR || 'dist'

  return {
    base,
    build: {
      outDir,
    },
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        registerType: 'prompt',
        includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
        manifest: {
          name: 'Leituras',
          short_name: 'Leituras',
          description: 'Controle de leituras offline com sincronização',
          theme_color: '#6366f1',
          background_color: '#0f172a',
          display: 'standalone',
          orientation: 'portrait',
          scope: base,
          start_url: base,
          icons: [
            {
              src: 'pwa-192x192.png',
              sizes: '192x192',
              type: 'image/png',
            },
            {
              src: 'pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png',
            },
            {
              src: 'pwa-512x512-maskable.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
        workbox: {
          globPatterns: ['**/*.{js,css,ico,png,svg,woff2,jpg,webmanifest}'],
          navigateFallback: `${base}index.html`,
          cleanupOutdatedCaches: true,
          runtimeCaching: [
            {
              urlPattern: ({ request }) => request.mode === 'navigate',
              handler: 'NetworkFirst',
              options: {
                cacheName: 'leituras-pages',
                networkTimeoutSeconds: 5,
                expiration: {
                  maxEntries: 8,
                  maxAgeSeconds: 60 * 60,
                },
              },
            },
            {
              urlPattern: ({ url }) =>
                url.pathname.endsWith('sw.js') ||
                url.pathname.includes('workbox-'),
              handler: 'NetworkOnly',
            },
            {
              urlPattern: ({ url }) => url.pathname.endsWith('index.html'),
              handler: 'NetworkFirst',
              options: {
                cacheName: 'leituras-index',
                networkTimeoutSeconds: 3,
                expiration: {
                  maxEntries: 2,
                  maxAgeSeconds: 60,
                },
              },
            },
          ],
        },
      }),
    ],
    test: {
      environment: 'jsdom',
      setupFiles: ['./src/test/setup.ts'],
      include: ['src/**/*.test.ts', 'apps-script/**/*.test.mjs'],
    },
  }
})