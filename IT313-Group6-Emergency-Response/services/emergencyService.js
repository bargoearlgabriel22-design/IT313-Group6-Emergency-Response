/**
 * ============================================================================
 * EMERGENCY SERVICE (services/emergencyService.js)
 * ============================================================================
 *
 * Owner: John Maverick Rosales
 * Purpose: Supabase CRUD operations for the `emergency_reports` table.
 *          Columns: id, category, severity, notes, photo_uri, latitude,
 *                   longitude, status, created_at
 */

import supabase from './supabaseClient';

const TABLE_NAME = 'emergency_reports';
const MAX_INLINE_PHOTO_BYTES = 2_500_000;

/**
 * Converts a local mobile photo URI (`file://` or `content://`) into a
 * base64 data URL so the image is stored in Supabase and renders reliably
 * on any phone or browser in Incident History.
 */
async function preparePhotoForSupabase(uri) {
  if (!uri || typeof uri !== 'string') return null;

  if (
    uri.startsWith('data:image/') ||
    uri.startsWith('http://') ||
    uri.startsWith('https://')
  ) {
    return uri;
  }

  try {
    const response = await fetch(uri);
    const blob = await response.blob();
    if (blob && blob.size > MAX_INLINE_PHOTO_BYTES) {
      return uri;
    }

    const dataUrl = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () =>
        resolve(typeof reader.result === 'string' ? reader.result : uri);
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });

    return dataUrl || uri;
  } catch (err) {
    console.warn('[emergencyService] Photo base64 conversion fallback:', err);
    return uri;
  }
}

/**
 * Fetch all emergency reports ordered by created_at descending.
 * @returns {Promise<Array>}
 */
export async function fetchEmergencyReports() {
  const { data, error } = await supabase
    .from(TABLE_NAME)
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(error.message || 'Failed to fetch emergency reports.');
  }

  return data || [];
}

/**
 * Create a new active emergency report in Supabase.
 * @param {object} payload - { category, severity, notes, photo_uri, latitude, longitude }
 * @returns {Promise<object>} Inserted row
 */
export async function createEmergencyReport(payload) {
  const preparedPhotoUri = await preparePhotoForSupabase(payload?.photo_uri ?? null);

  const newReport = {
    category: payload?.category || 'MEDICAL',
    severity: payload?.severity || 'CRITICAL',
    notes: payload?.notes || null,
    photo_uri: preparedPhotoUri,
    latitude: payload?.latitude ?? null,
    longitude: payload?.longitude ?? null,
    status: 'ACTIVE',
  };

  const { data, error } = await supabase
    .from(TABLE_NAME)
    .insert([newReport])
    .select()
    .single();

  if (error) {
    throw new Error(error.message || 'Failed to create emergency report.');
  }

  return data;
}

/**
 * Mark an active emergency report as RESOLVED.
 * @param {string|number} id - Report ID
 * @returns {Promise<object>} Updated row
 */
export async function resolveEmergencyReport(id) {
  if (!id) {
    throw new Error('Report ID is required to resolve an emergency report.');
  }

  const { data, error } = await supabase
    .from(TABLE_NAME)
    .update({ status: 'RESOLVED' })
    .eq('id', id)
    .select()
    .single();

  if (error) {
    throw new Error(error.message || 'Failed to resolve emergency report.');
  }

  return data;
}

/**
 * Update an existing emergency report's notes, severity, or category in Supabase.
 * @param {string|number} id - Report ID
 * @param {object} updates - { notes?, severity?, category? }
 * @returns {Promise<object>} Updated row
 */
export async function updateEmergencyReport(id, updates) {
  if (!id) {
    throw new Error('Report ID is required to update an emergency report.');
  }

  const payload = {};
  if (updates?.notes !== undefined) payload.notes = updates.notes;
  if (updates?.severity !== undefined) payload.severity = updates.severity;
  if (updates?.category !== undefined) payload.category = updates.category;

  const { data, error } = await supabase
    .from(TABLE_NAME)
    .update(payload)
    .eq('id', id)
    .select()
    .single();

  if (error) {
    throw new Error(error.message || 'Failed to update emergency report.');
  }

  return data;
}

/**
 * Delete an emergency report by ID.
 * @param {string|number} id - Report ID
 * @returns {Promise<string|number>} Deleted report ID
 */
export async function deleteEmergencyReport(id) {
  if (!id) {
    throw new Error('Report ID is required to delete an emergency report.');
  }

  const { error } = await supabase
    .from(TABLE_NAME)
    .delete()
    .eq('id', id);

  if (error) {
    throw new Error(error.message || 'Failed to delete emergency report.');
  }

  return id;
}

export default {
  fetchEmergencyReports,
  createEmergencyReport,
  updateEmergencyReport,
  resolveEmergencyReport,
  deleteEmergencyReport,
};
