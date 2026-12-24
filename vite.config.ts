import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

const pakket = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as {
  version: string;
};

export default defineConfig({
  // Relatieve paden, zodat de app ook in een submap werkt (bv. GitHub Pages).
  base: './',
  server: { port: 5173, strictPort: true },
  define: { __APP_VERSIE__: JSON.stringify(pakket.version) },
  plugins: [
    VitePWA({
      registerType: 'autoUpdate',
      workbox: {
        // Alles vooraf in de cache, ook de pianosamples: volledig offline.
        globPatterns: ['**/*.{js,css,html,mp3,png,txt}'],
      },
      manifest: {
        name: 'Melodisch dictee',
        short_name: 'Dictee',
        description: 'Oefen het melodisch dictee van de notenleer met echte pianoklank.',
        lang: 'nl',
        start_url: './',
        scope: './',
        display: 'standalone',
        background_color: '#f6f4ef',
        theme_color: '#1f3a5f',
        icons: [
          { src: 'icons/icoon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icoon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/icoon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
});
