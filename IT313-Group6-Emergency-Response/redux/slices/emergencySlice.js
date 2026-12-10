import { createSlice } from '@reduxjs/toolkit';

// Stub slice created in Phase 1A — implemented by John Maverick Rosales in Phase 2
const initialState = {
  reports: [],
  activeReport: null,
  loading: false,
  submitting: false,
  error: null,
};

const emergencySlice = createSlice({
  name: 'emergency',
  initialState,
  reducers: {},
});

export default emergencySlice.reducer;
