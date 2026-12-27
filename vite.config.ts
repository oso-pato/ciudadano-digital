import { defineConfig, loadEnv } from 'vite';
import { copyCustomMaps } from './src/data/copyCustomMaps';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', '');
  const host = env.VITE_HOST || '127.0.0.1';
  const devPort = Number(env.VITE_DEV_PORT || 5173);
  const previewPort = Number(env.VITE_PREVIEW_PORT || 4173);

  return {
    server: {
      host,
      port: devPort,
      strictPort: true
    },
    preview: {
      host,
      port: previewPort,
      strictPort: true
    },
    plugins: [copyCustomMaps()],
    build: {
      target: 'es2022',
      sourcemap: true
    }
  };
});
