import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'node:path';

export default defineConfig({
  plugins: [react()],
  base: './',
  publicDir: resolve(__dirname, 'public/branding'),
  build: {
    outDir: 'website-dist',
    emptyOutDir: true,
    rollupOptions: {
      input: resolve(__dirname, 'website.html'),
    },
  },
});
