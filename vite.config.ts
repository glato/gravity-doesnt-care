import { defineConfig } from 'vite';
import { resolve } from 'path';

export default defineConfig({
  resolve: {
    alias: {
      '@': resolve(__dirname, './src'),
    },
  },
  build: {
    target: 'esnext',
    minify: 'terser',
    rollupOptions: {
      output: {
        manualChunks: {
          'babylon': ['@babylonjs/core'],
          'babylon-loaders': ['@babylonjs/loaders']
        }
      }
    }
  },
  optimizeDeps: {
    include: ['@babylonjs/core', '@babylonjs/loaders']
  },
  server: {
    port: 3000,
    open: false
  }
});



