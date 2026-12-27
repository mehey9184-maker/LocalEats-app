import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig} from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig(() => {
  return {
    build: {
      rollupOptions: {
        output: {
          // Keep dependency boundaries explicit so optional features stay lazy.
          manualChunks(id) {
            const file = id.replaceAll('\\', '/');
            if (file.includes('commonjsHelpers')) return 'react-runtime';
            if (/\/node_modules\/(react|react-dom|scheduler)\//.test(file)) return 'react-runtime';
            if (/\/node_modules\/(motion|motion-dom|motion-utils|framer-motion|lucide-react|sonner)\//.test(file)) return 'ui-runtime';
            if (/\/node_modules\/@firebase\/(auth|app|component|util|logger|messaging|installations)\//.test(file)) return 'session';
            if (/\/node_modules\/(re2js|@firebase\/webchannel-wrapper)\//.test(file)) return 'document-transport';
            if (file.includes('/node_modules/@firebase/firestore/')) return 'document-store';
            if (file.includes('/node_modules/html5-qrcode/')) return 'qr-reader';
          },
        },
      },
    },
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
          // Precache only the two core Latin font assets; other unicode subsets load on demand.
          globPatterns: ["**/*.{js,css,html}", "assets/{inter,outfit}-latin-wght-normal-*.woff2"],
          // Installing the pickup app must not download optional tools in the background.
          globIgnores: ['assets/{qr-reader,document-store,document-transport,firestoreData,GlobalChatListener,ChatWidget,MapComponents,OptionalMapCanvases,useOfflineSync}-*.js'],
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
