/**
 * ============================================================================
 * SUPABASE HEALTH CHECK SERVICE (services/healthService.js)
 * ============================================================================
 *
 * Owner: @caballeroxyradnash03-coder (History, Connectivity & APK Packaging)
 * Purpose: Performs a lightweight connectivity and latency probe against the
 *          shared Supabase PostgreSQL backend so UI components can display
 *          live cloud sync status.
 */

import { supabase, isSupabaseConfigured } from './supabaseClient';

/**
 * Checks whether the Supabase backend is reachable and measures round-trip
 * latency using a minimal single-row select on the `hotlines` table.
 *
 * @returns {Promise<{ connected: boolean, latencyMs: number, error?: string }>}
 */
export async function checkSupabaseConnection() {
  if (!isSupabaseConfigured) {
    return {
      connected: false,
      latencyMs: 0,
      error: 'Supabase environment variables are not configured.',
    };
  }

  const startTime = Date.now();

  try {
    const { error } = await supabase
      .from('hotlines')
      .select('id')
      .limit(1);

    const latencyMs = Math.max(1, Date.now() - startTime);

    if (error) {
      return {
        connected: false,
        latencyMs,
        error: error.message || 'Supabase health check query failed.',
      };
    }

    return {
      connected: true,
      latencyMs,
    };
  } catch (err) {
    const latencyMs = Math.max(0, Date.now() - startTime);
    return {
      connected: false,
      latencyMs,
      error: err?.message || 'Network error while connecting to Supabase.',
    };
  }
}

export default {
  checkSupabaseConnection,
};
