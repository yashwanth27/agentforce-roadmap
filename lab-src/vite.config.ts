import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Built files are committed to ../lab so GitHub Pages can serve them without a build step.
export default defineConfig({
  base: './',
  plugins: [react()],
  build: {
    outDir: '../lab',
    emptyOutDir: true,
    rollupOptions: { output: { entryFileNames: 'assets/lab.js', chunkFileNames: 'assets/[name].js', assetFileNames: 'assets/[name][extname]' } },
  },
});
