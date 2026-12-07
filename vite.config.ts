import react from '@vitejs/plugin-react'
import { configDefaults, defineConfig } from 'vitest/config'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // Playwright's browser tests live in e2e/ and run with `npm run test:e2e`.
  test: { exclude: [...configDefaults.exclude, 'e2e/**'] },
})
