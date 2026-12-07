import react from '@vitejs/plugin-react'
import { configDefaults, defineConfig } from 'vitest/config'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // Browser tests (e2e/, `npm run test:e2e`) and database tests (supabase/tests/,
  // `npm run test:db`, they need the local stack) run apart from the unit tests.
  test: { exclude: [...configDefaults.exclude, 'e2e/**', 'supabase/**'] },
})
