/**
 * ============================================================================
 * HOTLINE SERVICE (services/hotlineService.js)
 * ============================================================================
 *
 * Owner: @bargoearlgabriel22-design
 * Layer: Service Layer (Isolates all Supabase database CRUD for hotlines)
 *
 * Table: `hotlines`
 * Operations:
 *  - fetchHotlines(): Reads all emergency hotlines from Supabase (with default fallback)
 *  - addHotline(hotline): Inserts a new emergency hotline into Supabase
 *  - updateHotline(id, updates): Updates an existing hotline in Supabase
 *  - deleteHotline(id): Deletes a hotline from Supabase (or local fallback item)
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

export async function addHotline(hotline) {
  if (!isSupabaseConfigured) {
    throw new Error(
      'Supabase is not configured. Add EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_KEY to your .env.local file.'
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

export async function updateHotline(id, updates) {
  if (!id) {
    throw new Error('Hotline ID is required to update.');
  }

  // If editing a fallback item before Supabase has rows, insert it as a real Supabase row
  if (String(id).startsWith('default-')) {
    return await addHotline(updates);
  }

  if (!isSupabaseConfigured) {
    throw new Error('Supabase is not configured.');
  }

  const normalizedCategory = (updates.category || 'POLICE').toUpperCase();
  const payload = {
    name: updates.name.trim(),
    category: normalizedCategory,
    role: updates.role?.trim() || 'Community Response Unit',
    phone: updates.phone.trim(),
    availability: updates.availability?.trim() || '24/7 Active Hotline',
    icon: updates.icon || CATEGORY_ICONS[normalizedCategory] || '📞',
  };

  const { data, error } = await supabase
    .from('hotlines')
    .update(payload)
    .eq('id', id)
    .select()
    .single();

  if (error) {
    throw new Error(error.message || 'Failed to update hotline in Supabase.');
  }

  return data;
}

export async function deleteHotline(id) {
  if (!id) {
    throw new Error('Hotline ID is required to delete.');
  }

  // Default fallback entries only exist in client state until Supabase rows are added
  if (String(id).startsWith('default-')) {
    return id;
  }

  if (!isSupabaseConfigured) {
    throw new Error('Supabase is not configured.');
  }

  const { error } = await supabase
    .from('hotlines')
    .delete()
    .eq('id', id);

  if (error) {
    throw new Error(error.message || 'Failed to delete hotline from Supabase.');
  }

  return id;
}

export default {
  DEFAULT_HOTLINES,
  fetchHotlines,
  addHotline,
  updateHotline,
  deleteHotline,
};
