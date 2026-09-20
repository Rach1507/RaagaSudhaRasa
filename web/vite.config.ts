import { defineConfig } from 'vite'

export default defineConfig({
  base: '/RaagaSudhaRasa/',
  server: {
    fs: { allow: ['..'] },
  },
  test: {
    include: ['src/**/*.test.ts', '../shared/**/*.test.ts'],
  },
})
