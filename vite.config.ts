import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

// base './' so the built site works from any folder or static host.
export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
  // Engine tests play hundreds of whole lives; shared CI runners need more than vitest's default 5 s.
  test: { environment: 'node', include: ['src/**/*.test.ts'], testTimeout: 30_000 },
} as never)
