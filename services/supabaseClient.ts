
/// <reference types="vite/client" />

import { createClient, SupabaseClient } from '@supabase/supabase-js';

// Credentials provided by user
const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

let supabaseInstance: SupabaseClient | null = null;

export const getSupabase = (): SupabaseClient | null => {
  if (supabaseInstance) return supabaseInstance;

  if (!SUPABASE_URL || !SUPABASE_KEY || SUPABASE_URL.includes('your-project-id')) {
    return null;
  }

  // Check if URL is localhost - this won't work in the cloud preview
  if (SUPABASE_URL.includes('localhost') || SUPABASE_URL.includes('127.0.0.1')) {
    console.warn("Supabase URL is set to localhost. This will not work in the cloud preview environment.");
    return null;
  }

  try {
    // Basic URL validation
    new URL(SUPABASE_URL);
    
    supabaseInstance = createClient(SUPABASE_URL, SUPABASE_KEY, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
      }
    });
    return supabaseInstance;
  } catch (error) {
    console.error("Failed to initialize Supabase client (Invalid URL?):", error);
    return null;
  }
};

// Helper to check configuration status
export const isSupabaseConfigured = (): boolean => {
  return !!(SUPABASE_URL && SUPABASE_KEY && !SUPABASE_URL.includes('your-project-id'));
};

export const supabase = getSupabase();
