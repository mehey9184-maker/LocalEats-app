import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig} from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        strategies: 'injectManifest',
        srcDir: 'src',
        filename: 'sw.ts',
        registerType: 'autoUpdate',
        injectRegister: 'inline',
        injectManifest: {
          maximumFileSizeToCacheInBytes: 6000000,
          globPatterns: ['**/*.{js,css,html}', 'localeats-brand-v1.svg', 'logo.png', 'pwa-icon-192.png', 'pwa-icon-512.png', 'apple-touch-icon.png', 'icon-192.png', 'badge-72.png', 'manifest.json'],
        },
        manifest: {
          id: "/",
          scope: "/",
          short_name: "LocalEats",
          name: "LocalEats | Local's Best Kota & Braai",
          icons: [
            {
              src: "/pwa-icon-192.png",
              type: "image/png",
              sizes: "192x192"
            },
            {
              src: "/pwa-icon-512.png",
              type: "image/png",
              sizes: "512x512"
            }
          ],
          start_url: ".",
          display: "standalone",
          theme_color: "#FF6B00",
          background_color: "#ffffff"
        },
        devOptions: {
          enabled: false,
          type: 'module'
        }
      })
    ],
    // Private Gemini keys belong to the server API only. Never replace them into browser JS.
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
      dedupe: ['react', 'react-dom'],
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modifyâfile watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
    },
  };
});
