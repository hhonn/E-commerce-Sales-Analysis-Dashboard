import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.REACT_APP_SUPABASE_URL;
const supabaseAnonKey = process.env.REACT_APP_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  console.warn(
    '⚠️ Supabase credentials not found. Set REACT_APP_SUPABASE_URL and REACT_APP_SUPABASE_ANON_KEY in .env file.\n' +
    '   Falling back to local-only mode.'
  );
}

export const supabase = supabaseUrl && supabaseAnonKey
  ? createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
      storageKey: 'sb-auth-token',
      // Bypass navigator.locks to prevent LockManager timeout deadlock
      lock: (name, acquireTimeout, fn) => {
        // Execute the lock callback immediately without navigator.locks
        return fn();
      },
    },
  })
  : null;

export const isSupabaseConfigured = () => !!supabase;