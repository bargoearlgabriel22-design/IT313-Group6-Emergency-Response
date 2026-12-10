import { createSlice } from '@reduxjs/toolkit';

// Stub slice created in Phase 1A — implemented by @jeroldsantua00 in Phase 2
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
  reducers: {},
});

export default profileSlice.reducer;
