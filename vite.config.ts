import { defineConfig } from 'vite';
export default defineConfig({ base: './', server: { host: '127.0.0.1', port: 5210, strictPort: true }, preview: { host: '127.0.0.1', port: 5210 }, build: { target: 'esnext', chunkSizeWarningLimit: 3000 } });
