/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Supabase project URL. Without it (and the key) the app only offers the demo mode. */
  readonly VITE_SUPABASE_URL?: string;
  /** Supabase publishable (anon) key: public by design, Row Level Security protects the data. */
  readonly VITE_SUPABASE_PUBLISHABLE_KEY?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
