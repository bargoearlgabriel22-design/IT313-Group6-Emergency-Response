/**
 * ============================================================================
 * ICE CONTACTS SERVICE (services/iceContactService.js)
 * ============================================================================
 *
 * Owner: @bargoearlgabriel22-design
 * Layer: Service Layer (Isolates Supabase CRUD for In Case of Emergency contacts)
 *
 * Table: `ice_contacts`
 * Columns: id, name, phone, relationship, availability, is_primary, created_at
 *
 * Includes graceful AsyncStorage fallback if the `ice_contacts` table has not
 * been created in Supabase yet so CRUD works offline & during setup.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import supabase, { isSupabaseConfigured } from './supabaseClient';

const TABLE_NAME = 'ice_contacts';
const LOCAL_STORAGE_KEY = '@ice_contacts_local';

export const DEFAULT_ICE_CONTACTS = [
  {
    id: 'local-ice-1',
    name: 'Maria Dela Cruz',
    phone: '0917-123-4567',
    relationship: 'Parent / Guardian',
    availability: 'Primary In Case of Emergency (ICE)',
    is_primary: true,
  },
];

function isMissingTableError(error) {
  const msg = String(error?.message || '').toLowerCase();
  return (
    msg.includes('does not exist') ||
    msg.includes('could not find the table') ||
    error?.code === '42P01' ||
    error?.code === 'PGRST205'
  );
}

async function readLocalContacts() {
  try {
    const raw = await AsyncStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return DEFAULT_ICE_CONTACTS;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : DEFAULT_ICE_CONTACTS;
  } catch {
    return DEFAULT_ICE_CONTACTS;
  }
}

async function writeLocalContacts(list) {
  try {
    await AsyncStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(list));
  } catch (err) {
    console.warn('[iceContactService] Local fallback write warning:', err);
  }
}

/**
 * Fetch all ICE contacts from Supabase `ice_contacts` table.
 */
export async function fetchIceContacts() {
  if (!isSupabaseConfigured) {
    const localData = await readLocalContacts();
    return { data: localData, source: 'local' };
  }

  const { data, error } = await supabase
    .from(TABLE_NAME)
    .select('*')
    .order('is_primary', { ascending: false })
    .order('created_at', { ascending: true });

  if (error) {
    if (isMissingTableError(error)) {
      const localData = await readLocalContacts();
      return { data: localData, source: 'local' };
    }
    throw new Error(error.message || 'Failed to fetch ICE contacts from Supabase.');
  }

  return {
    data: data || [],
    source: 'supabase',
  };
}

/**
 * Create a new ICE contact in Supabase `ice_contacts` table.
 */
export async function addIceContact(contact) {
  const payload = {
    name: contact.name.trim(),
    phone: contact.phone.trim(),
    relationship: contact.relationship?.trim() || 'Family / Guardian',
    availability: contact.is_primary
      ? 'Primary In Case of Emergency (ICE)'
      : 'Secondary ICE Contact',
    is_primary: Boolean(contact.is_primary),
  };

  if (!isSupabaseConfigured) {
    const existing = await readLocalContacts();
    const created = {
      ...payload,
      id: `local-ice-${Date.now()}`,
      created_at: new Date().toISOString(),
    };
    const next = payload.is_primary
      ? [created, ...existing.map((c) => ({ ...c, is_primary: false }))]
      : [...existing, created];
    await writeLocalContacts(next);
    return { contact: created, source: 'local' };
  }

  const { data, error } = await supabase
    .from(TABLE_NAME)
    .insert([payload])
    .select()
    .single();

  if (error) {
    if (isMissingTableError(error)) {
      const existing = await readLocalContacts();
      const created = {
        ...payload,
        id: `local-ice-${Date.now()}`,
        created_at: new Date().toISOString(),
      };
      await writeLocalContacts([...existing, created]);
      return { contact: created, source: 'local' };
    }
    throw new Error(error.message || 'Failed to add ICE contact to Supabase.');
  }

  return { contact: data, source: 'supabase' };
}

/**
 * Update an existing ICE contact in Supabase `ice_contacts` table.
 */
export async function updateIceContact(id, updates) {
  if (!id) {
    throw new Error('ICE Contact ID is required to update.');
  }

  const payload = {
    name: updates.name.trim(),
    phone: updates.phone.trim(),
    relationship: updates.relationship?.trim() || 'Family / Guardian',
    availability: updates.is_primary
      ? 'Primary In Case of Emergency (ICE)'
      : 'Secondary ICE Contact',
    is_primary: Boolean(updates.is_primary),
  };

  if (!isSupabaseConfigured || String(id).startsWith('local-ice-')) {
    const existing = await readLocalContacts();
    const updated = { ...payload, id };
    const next = existing.map((c) => (c.id === id ? updated : c));
    await writeLocalContacts(next);
    return { contact: updated, source: 'local' };
  }

  const { data, error } = await supabase
    .from(TABLE_NAME)
    .update(payload)
    .eq('id', id)
    .select()
    .single();

  if (error) {
    throw new Error(error.message || 'Failed to update ICE contact in Supabase.');
  }

  return { contact: data, source: 'supabase' };
}

/**
 * Delete an ICE contact by ID from Supabase `ice_contacts` table.
 */
export async function deleteIceContact(id) {
  if (!id) {
    throw new Error('ICE Contact ID is required to delete.');
  }

  if (!isSupabaseConfigured || String(id).startsWith('local-ice-')) {
    const existing = await readLocalContacts();
    const next = existing.filter((c) => c.id !== id);
    await writeLocalContacts(next);
    return id;
  }

  const { error } = await supabase
    .from(TABLE_NAME)
    .delete()
    .eq('id', id);

  if (error) {
    throw new Error(error.message || 'Failed to delete ICE contact from Supabase.');
  }

  return id;
}

export default {
  DEFAULT_ICE_CONTACTS,
  fetchIceContacts,
  addIceContact,
  updateIceContact,
  deleteIceContact,
};
