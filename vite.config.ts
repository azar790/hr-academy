import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  base: '/hr-academy/',
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'prompt',
      injectRegister: false,
      manifest: {
        id: './',
        name: 'HR Academy',
        short_name: 'HR Academy',
        lang: 'az',
        description: 'Əmək Məcəlləsini öyrənmək üçün tədris platforması.',
        start_url: './',
        scope: './',
        display: 'standalone',
        theme_color: '#173d34',
        background_color: '#f5f7f5',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        cleanupOutdatedCaches: true,
        clientsClaim: true,
        globPatterns: ['**/*.{html,js,css,json,svg,png,webmanifest}'],
        navigateFallback: 'index.html',
      },
    }),
  ],
})
