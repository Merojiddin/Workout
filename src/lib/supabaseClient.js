import { createClient } from '@supabase/supabase-js'

/**
 * Step 12 - Supabase client.
 *
 * The client is only created when BOTH env vars are present. When they are
 * missing the app runs in LOCAL MODE (localStorage only) and `supabase` stays
 * null, so every caller must guard with `isSupabaseConfigured` first.
 *
 * Only the public anon key is used here. The service_role key must never reach
 * the frontend.
 */

const env = import.meta.env || {}
const supabaseUrl = env.VITE_SUPABASE_URL
const supabaseAnonKey = env.VITE_SUPABASE_ANON_KEY

export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
    supabaseAnonKey &&
    typeof supabaseUrl === 'string' &&
    typeof supabaseAnonKey === 'string' &&
    supabaseUrl.startsWith('http'),
)

// Explicitly keep Supabase's existing default so previously signed-in browsers
// and the local sign-out fallback refer to the very same project session.
export const authStorageKey = isSupabaseConfigured
  ? `sb-${new URL(supabaseUrl).hostname.split('.')[0]}-auth-token`
  : null

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        storageKey: authStorageKey,
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null
