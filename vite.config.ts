import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', '');
  const apiTarget = env.VITE_API_TARGET || 'http://localhost:8000';
  const s3Target = env.VITE_S3_TARGET || 'http://localhost:9000';

  return {
    plugins: [react()],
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
  };
});
