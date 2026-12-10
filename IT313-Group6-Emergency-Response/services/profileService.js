import supabase from './supabaseClient';

const DEFAULT_USER_ID = 'default-user';

/**
 * Fetch the user's profile row (id = 'default-user') from Supabase.
 * Returns null if no profile row exists yet.
 */
export async function fetchUserProfile() {
  const { data, error } = await supabase
    .from('profiles')
    .select(
      'id, name, student_id, course, year_level, blood_type, home_address, contact_name, contact_phone, relationship, updated_at'
    )
    .eq('id', DEFAULT_USER_ID)
    .maybeSingle();

  if (error) {
    throw new Error(error.message || 'Failed to fetch user profile from Supabase.');
  }

  return data;
}

/**
 * Upsert the user's profile row (id = 'default-user') in Supabase
 * and return the saved record.
 */
export async function upsertUserProfile(profileData) {
  const payload = {
    id: DEFAULT_USER_ID,
    name: profileData?.name ?? '',
    student_id: profileData?.student_id ?? '',
    course: profileData?.course ?? '',
    year_level: profileData?.year_level ?? '',
    blood_type: profileData?.blood_type ?? '',
    home_address: profileData?.home_address ?? '',
    contact_name: profileData?.contact_name ?? '',
    contact_phone: profileData?.contact_phone ?? '',
    relationship: profileData?.relationship ?? '',
    updated_at: new Date().toISOString(),
  };

  const { data, error } = await supabase
    .from('profiles')
    .upsert(payload, { onConflict: 'id' })
    .select()
    .single();

  if (error) {
    throw new Error(error.message || 'Failed to save user profile to Supabase.');
  }

  return data;
}
