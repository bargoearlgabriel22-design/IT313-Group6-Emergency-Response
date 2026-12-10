import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  profile: null,
  loading: false,
  saving: false,
  error: null,
  lastSavedAt: null,
};

const profileSlice = createSlice({
  name: 'profile',
  initialState,
  reducers: {
    fetchProfileRequest(state) {
      state.loading = true;
      state.error = null;
    },
    fetchProfileSuccess(state, action) {
      state.loading = false;
      state.profile = action.payload;
      state.error = null;
      if (action.payload?.updated_at) {
        state.lastSavedAt = action.payload.updated_at;
      }
    },
    fetchProfileFailure(state, action) {
      state.loading = false;
      state.error = action.payload || 'Failed to load profile from Supabase.';
    },
    saveProfileRequest(state) {
      state.saving = true;
      state.error = null;
    },
    saveProfileSuccess(state, action) {
      state.saving = false;
      state.profile = action.payload;
      state.error = null;
      state.lastSavedAt = action.payload?.updated_at || new Date().toISOString();
    },
    saveProfileFailure(state, action) {
      state.saving = false;
      state.error = action.payload || 'Failed to save profile to Supabase.';
    },
    clearProfileError(state) {
      state.error = null;
    },
  },
});

export const {
  fetchProfileRequest,
  fetchProfileSuccess,
  fetchProfileFailure,
  saveProfileRequest,
  saveProfileSuccess,
  saveProfileFailure,
  clearProfileError,
} = profileSlice.actions;

export default profileSlice.reducer;
