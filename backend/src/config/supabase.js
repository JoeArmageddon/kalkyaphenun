import { createClient } from '@supabase/supabase-js';

import { env } from './env.js';

export const supabase =
  env.supabase.url && env.supabase.serviceRoleKey
    ? createClient(env.supabase.url, env.supabase.serviceRoleKey, {
        auth: {
          persistSession: false,
          autoRefreshToken: false
        }
      })
    : null;

export const requireSupabase = () => {
  if (!supabase) {
    const error = new Error('Supabase is not configured. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.');
    error.statusCode = 500;
    throw error;
  }

  return supabase;
};
