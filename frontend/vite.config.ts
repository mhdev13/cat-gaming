import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    tailwindcss(),
    react(),
  ],

  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:8000',
        changeOrigin: true,
      },
    },
  },

  build: {
    // Chunk vendor three.js memang >500KB minified; dibatasi 700KB agar
    // warning hanya muncul bila benar-benar membengkak.
    chunkSizeWarningLimit: 700,
    rollupOptions: {
      output: {
        // Pisahkan three.js (dan turunannya) ke chunk vendor sendiri
        // agar route Arena tidak memicu warning chunk >500KB berulang.
        manualChunks(id: string) {
          if (id.includes('node_modules/three')) return 'three-vendor';
          return undefined;
        },
      },
    },
  },

  resolve: {
    alias: {
      '@': '/src',
    },
  },
});
