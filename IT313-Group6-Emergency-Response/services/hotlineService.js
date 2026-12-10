/**
 * ============================================================================
 * HOTLINE SERVICE (services/hotlineService.js)
 * ============================================================================
 *
 * Owner: @bargoearlgabriel22-design (Branch: feature/final-bargo-dashboard)
 * Layer: Service Layer (Isolates all Supabase database operations for hotlines)
 *
 * Table: `hotlines`
 * Operations:
 *  - fetchHotlines(): Reads all emergency hotlines from Supabase (with default fallback)
 *  - addHotline(hotline): Inserts a new emergency hotline into Supabase
 */

import supabase, { isSupabaseConfigured } from './supabaseClient';

export const DEFAULT_HOTLINES = [
  {
    id: 'default-1',
    name: 'National Emergency Dispatch',
    category: 'POLICE',
    role: 'National Police & Rescue',
    phone: '911',
    availability: '24/7 Priority Hotline',
    icon: '🚨',
  },
  {
    id: 'default-2',
    name: 'Barangay Health & Rescue Hub',
    category: 'MEDICAL',
    role: 'Medical & Disaster Unit',
    phone: '(032) 231-1234',
    availability: 'Local Station',
    icon: '🚑',
  },
  {
    id: 'default-3',
    name: 'Bureau of Fire Protection (BFP)',
    category: 'FIRE',
    role: 'Fire & Rescue Squad',
    phone: '(032) 254-7890',
    availability: '24/7 Active Duty',
    icon: '🚒',
  },
];

const CATEGORY_ICONS = {
  POLICE: '🚨',
  MEDICAL: '🚑',
  FIRE: '🚒',
};

/**
 * Fetches all emergency hotlines from Supabase `hotlines` table.
 * Falls back gracefully to DEFAULT_HOTLINES if `.env` is not configured yet
 * or if the Supabase table currently has no rows.
 */
export async function fetchHotlines() {
  if (!isSupabaseConfigured) {
    return {
      data: DEFAULT_HOTLINES,
      source: 'fallback',
    };
  }

  const { data, error } = await supabase
    .from('hotlines')
    .select('*')
    .order('created_at', { ascending: true });

  if (error) {
    throw new Error(error.message || 'Failed to fetch hotlines from Supabase.');
  }

  if (!data || data.length === 0) {
    return {
      data: DEFAULT_HOTLINES,
      source: 'fallback',
    };
  }

  return {
    data,
    source: 'supabase',
  };
}

/**
 * Inserts a new emergency hotline into Supabase `hotlines` table.
 *
 * @param {{ name: string, category: string, role?: string, phone: string, availability?: string, icon?: string }} hotline
 */
export async function addHotline(hotline) {
  if (!isSupabaseConfigured) {
    throw new Error(
      'Supabase is not configured. Add EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY to your .env file.'
    );
  }

  const normalizedCategory = (hotline.category || 'POLICE').toUpperCase();
  const payload = {
    name: hotline.name.trim(),
    category: normalizedCategory,
    role: hotline.role?.trim() || 'Community Response Unit',
    phone: hotline.phone.trim(),
    availability: hotline.availability?.trim() || '24/7 Active Hotline',
    icon: hotline.icon || CATEGORY_ICONS[normalizedCategory] || '📞',
  };

  const { data, error } = await supabase
    .from('hotlines')
    .insert([payload])
    .select()
    .single();

  if (error) {
    throw new Error(error.message || 'Failed to save hotline to Supabase.');
  }

  return data;
}

export default {
  DEFAULT_HOTLINES,
  fetchHotlines,
  addHotline,
};
