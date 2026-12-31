import path from 'node:path'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  resolve: { alias: { '@': path.resolve(import.meta.dirname, 'src'), 'server-only': path.resolve(import.meta.dirname, 'src/lib/data/server-only.stub.ts') } },
  test: { environment: 'jsdom', include: ['src/**/*.test.{ts,tsx}'] },
})
