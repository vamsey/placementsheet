import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
export default defineConfig({
  plugins: [react()],
  build: { outDir: 'dist/client' },
  preview: {
    allowedHosts: ['bought-appliances-converter-reprint.trycloudflare.com'],
  },
  test: {
    environment: 'jsdom',
    setupFiles: './src/test/setup.ts',
    css: false,
    exclude: ['node_modules/**', 'dist/**', 'output/**'],
  },
})
