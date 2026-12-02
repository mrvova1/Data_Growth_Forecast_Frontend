import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import mkcert from 'vite-plugin-mkcert';
import { VitePWA } from 'vite-plugin-pwa';


export default defineConfig(({ mode, command }) => {
  const env = loadEnv(mode, '.', '');
  const apiTarget = env.VITE_API_TARGET || 'http://127.0.0.1:8000';
  const s3Target = env.VITE_S3_TARGET || 'http://127.0.0.1:9000';
  const isBuild = command === 'build';

  return {
    // `npm run build` is a root build for local preview; the Pages command
    // overrides this to the repository subpath via the Vite CLI.
    base: '/',
    plugins: [
      react(),
      // The HTTPS certificate is needed only for the local Node/Vite server.
      // Version 1.x supports the project's Node 22.16 runtime and automatically
      // includes local network IP addresses in the certificate SAN list.
      ...(!isBuild ? [mkcert({ savePath: '.cert' })] : []),
      VitePWA({
        registerType: 'autoUpdate',
        injectRegister: false,
        devOptions: {
          enabled: true,
          type: 'module',
        },
        includeAssets: [
          'pwa-192x192.png',
          'pwa-512x512.png',
          'assets/default-service-image.png',
          'assets/default-service-video.mp4',
        ],
        manifest: {
          id: './',
          name: 'Прогноз роста объёма данных',
          short_name: 'Data Growth',
          description: 'Каталог факторов роста объёма данных для администраторов БД',
          start_url: './',
          scope: './',
          display: 'standalone',
          orientation: 'any',
          background_color: '#111419',
          theme_color: '#111419',
          lang: 'ru',
          categories: ['business', 'productivity', 'utilities'],
          icons: [
            {
              src: 'pwa-192x192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: 'pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: 'pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
        workbox: {
          globPatterns: ['**/*.{js,css,html,ico,png,svg,json,webmanifest,mp4}'],
          navigateFallback: 'index.html',
          cleanupOutdatedCaches: true,
        },
      }),
    ],
    server: {
      host: '0.0.0.0',
      port: 3000,
      strictPort: true,
      proxy: {
        '/api': {
          target: apiTarget,
          changeOrigin: true,
          secure: false,
        },
        '/s3': {
          target: s3Target,
          changeOrigin: true,
          secure: false,
          rewrite: (path) => path.replace(/^\/s3/, ''),
        },
      },
    },
    preview: {
      host: '0.0.0.0',
      port: 4173,
      strictPort: true,
    },
  };
});
