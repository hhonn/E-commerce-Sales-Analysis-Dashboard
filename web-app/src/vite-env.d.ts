/// <reference types="vite/client" />
interface ImportMetaEnv {
  readonly VITE_SMALL_FILES?: string;
  readonly VITE_DUCKDB_CDN?: string;
  readonly VITE_SUPABASE_URL?: string;
  readonly VITE_SUPABASE_KEY?: string;
}
