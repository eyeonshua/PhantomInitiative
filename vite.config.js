import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';
export default defineConfig({
  server: { host: '0.0.0.0', port: 5173, cors: true },
  build: { rollupOptions: { input: {
    main: fileURLToPath(new URL('./index.html', import.meta.url)),
    background: fileURLToPath(new URL('./background.html', import.meta.url))
  } } }
});
