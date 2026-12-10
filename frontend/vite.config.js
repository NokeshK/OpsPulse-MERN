import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ command }) => ({
  // GitHub Pages project sites are served from /<repo>/ — so production builds
  // must prefix every asset with the repository base path. Local dev keeps the
  // plain "/" base. Override with VITE_BASE if the repo is renamed.
  base: process.env.VITE_BASE || (command === 'build' ? '/OpsPulse-MERN/' : '/'),
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:5001',
        changeOrigin: true,
      },
    },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: './src/tests/setup.js',
  },
}));
