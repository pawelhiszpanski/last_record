import { defineConfig } from 'vite'

export default defineConfig({
  base: './',
  // The SQL worker loads this dependency only on the first query.
  optimizeDeps: { include: ['sql.js'] },
})
