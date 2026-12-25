import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  base: '/barbearia-santos/',
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'apple-touch-icon.png', 'pwa-192.png', 'pwa-512.png'],
      manifest: {
        name: 'Barbearia Santos',
        short_name: 'Santos',
        description: 'Gestão da Barbearia Santos — agenda, caixa e clientes.',
        lang: 'pt-BR',
        theme_color: '#0C0C0E',
        background_color: '#0C0C0E',
        display: 'standalone',
        orientation: 'portrait-primary',
        start_url: '/barbearia-santos/',
        scope: '/barbearia-santos/',
        icons: [
          {
            src: 'pwa-192.png',
            sizes: '192x192',
            type: 'image/png',
          },
          {
            src: 'pwa-512.png',
            sizes: '512x512',
            type: 'image/png',
          },
          {
            src: 'pwa-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,webmanifest,woff2}'],
        navigateFallback: '/barbearia-santos/index.html',
      },
    }),
  ],
})
