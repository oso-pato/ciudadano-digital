import { defineConfig } from 'vite';
import { localMaps } from './server';

export default defineConfig({
  plugins: [localMaps()],
  server: { host: '127.0.0.1', port: 5174, strictPort: true, cors: false }
});
