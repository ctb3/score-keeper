import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  base: './',
  /**
   * Pinned, and strict rather than "find the next free port". Saved games live
   * in localStorage, which is per-origin, so a server that quietly moves to
   * another port looks like it has lost every game. Preview shares the port so
   * the built app sees the same saved games as the dev one.
   */
  server: { port: 5183, strictPort: true },
  preview: { port: 5183, strictPort: true },
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icons/apple-touch-icon.png', 'icons/favicon.svg'],
      workbox: {
        // Fonts and JS/CSS are all local, so the whole shell precaches.
        globPatterns: ['**/*.{js,css,html,woff2,png,svg}'],
      },
      manifest: {
        name: 'Score Keeper — 5 Crowns',
        short_name: 'Score Keeper',
        description: 'Keep score for 5 Crowns. Works offline.',
        theme_color: '#12101A',
        background_color: '#12101A',
        display: 'standalone',
        orientation: 'portrait',
        start_url: './',
        scope: './',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          {
            src: 'icons/maskable-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
    }),
  ],
  test: {
    environment: 'jsdom',
    globals: true,
  },
});
