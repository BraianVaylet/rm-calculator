import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  // 127.0.0.1 y no localhost: mismo sitio que los emuladores (firebase.json), así
  // el iframe del emulador de Auth no queda con almacenamiento particionado y el
  // resultado del redirect de Google llega (FE-1).
  server: { host: '127.0.0.1', port: 5173, strictPort: true },
  preview: { port: 4173, strictPort: true },
  build: { target: 'es2023', sourcemap: true },
});
