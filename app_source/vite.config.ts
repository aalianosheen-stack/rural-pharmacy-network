/// <reference types="vitest" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';

// Builds ONE self-contained index.html (all code + styles inside) that opens offline.
export default defineConfig({
  plugins: [react(), viteSingleFile()],
  test: { globals: true },
  build: { outDir: 'dist', assetsInlineLimit: 100000000, cssCodeSplit: false },
});
