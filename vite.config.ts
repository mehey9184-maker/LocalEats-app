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
        // The explicit artwork glob includes the manifest icons once.
        includeManifestIcons: false,
        injectManifest: {
          sourcemap: false,
          maximumFileSizeToCacheInBytes: 6000000,
          // Precache only the two core Latin font assets; other unicode subsets load on demand.
          globPatterns: ["**/*.{js,css,html}", "assets/{inter,outfit}-latin-wght-normal-*.woff2","welcome-kota-v1.webp","app-cover-v1-*.png"],
        },
        manifest: {
          id: "/",
          scope: "/",
          short_name: "LocalEats",
          name: "LocalEats | Local's Best Kota & Braai",
          icons: [
            {
              src: "/app-cover-v1-192.png",
              type: "image/png",
              sizes: "192x192"
            },
            {
              src: "/app-cover-v1-512.png",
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
    // Never publish browser source maps or private diagnostic arguments.
    build: { sourcemap: false },
    esbuild: { drop: ['console'] as Array<'console'> },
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
