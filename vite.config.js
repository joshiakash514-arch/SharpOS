import { defineConfig } from 'vite';

export default defineConfig({
  // Capacitor loads the built app from a local WebView origin.
  base: './',
  build: {
    outDir: 'dist',
    emptyOutDir: true,
  },
});
