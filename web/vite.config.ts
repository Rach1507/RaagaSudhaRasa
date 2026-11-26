import { defineConfig } from 'vite'

export default defineConfig({
  base: '/RaagaSudhaRasa/',
  // shared/ sits outside web/, so force its packages to resolve from web/node_modules
  // (CI installs only web/; there is no root node_modules there)
  resolve: { dedupe: ['zod', 'js-yaml'] },
  server: {
    fs: { allow: ['..'] },
  },
  test: {
    include: ['src/**/*.test.ts', '../shared/**/*.test.ts'],
  },
})
