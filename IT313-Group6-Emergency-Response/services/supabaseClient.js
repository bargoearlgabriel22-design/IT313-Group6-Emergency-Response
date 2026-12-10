/**
 * ============================================================================
 * SUPABASE CLIENT CONFIGURATION (services/supabaseClient.js)
 * ============================================================================
 *
 * Owner: @bargoearlgabriel22-design (Shared Foundation - Phase 1A)
 * Purpose: Initializes and exports the shared Supabase client used by all
 *          service modules (hotlineService, emergencyService, profileService,
 *          healthService).
 *
 * Credentials are loaded from local `.env` via Expo's EXPO_PUBLIC_* variables.
 */

import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL || '';
const SUPABASE_KEY =
  process.env.EXPO_PUBLIC_SUPABASE_KEY ||
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ||
  '';

export const isSupabaseConfigured =
  Boolean(SUPABASE_URL) &&
  Boolean(SUPABASE_KEY) &&
  !SUPABASE_URL.includes('your-project-id') &&
  !SUPABASE_KEY.includes('your-publishable') &&
  !SUPABASE_KEY.includes('your-public-anon-key');

if (!isSupabaseConfigured) {
  console.warn(
    '[SupabaseClient] Missing EXPO_PUBLIC_SUPABASE_URL or EXPO_PUBLIC_SUPABASE_KEY in .env.local. Using fallback placeholder until configured.'
  );
}

const supabase = createClient(
  SUPABASE_URL || 'https://placeholder.supabase.co',
  SUPABASE_KEY || 'placeholder-anon-key',
  {
    auth: {
      storage: Platform.OS === 'web' ? undefined : AsyncStorage,
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: false,
    },
  }
);

export { supabase };
export default supabase;
