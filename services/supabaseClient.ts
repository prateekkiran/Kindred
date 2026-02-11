
import { createClient, SupabaseClient } from '@supabase/supabase-js';

// Credentials provided by user
const SUPABASE_URL = 'https://gmmieqdkfhpsavouonfz.supabase.co';
const SUPABASE_KEY = 'sb_publishable_AIPftlW76BWeS7pQJlAVaQ_zS_OnkT7';

let supabaseInstance: SupabaseClient | null = null;

export const getSupabase = (): SupabaseClient | null => {
  if (supabaseInstance) return supabaseInstance;

  try {
    supabaseInstance = createClient(SUPABASE_URL, SUPABASE_KEY, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
      }
    });
    return supabaseInstance;
  } catch (error) {
    console.error("Failed to initialize Supabase client:", error);
    return null;
  }
};

// Helper to check configuration status
export const isSupabaseConfigured = (): boolean => {
  return true; // We have hardcoded keys now
};

export const supabase = getSupabase();
