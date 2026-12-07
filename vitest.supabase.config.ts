import { defineConfig } from "vitest/config";

/** Database tests: they need the local stack (`npx supabase start`). Run with `npm run test:db`. */
export default defineConfig({
  test: {
    include: ["supabase/tests/**/*.test.ts"],
    testTimeout: 20000,
    hookTimeout: 30000,
  },
});
