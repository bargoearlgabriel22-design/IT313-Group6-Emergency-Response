import { createSlice } from '@reduxjs/toolkit';

// Stub slice created in Phase 1A — implemented by @bargoearlgabriel22-design in Phase 1B
const initialState = {
  items: [],
  communityStatus: 'SAFE',
  loading: false,
  error: null,
};

const hotlinesSlice = createSlice({
  name: 'hotlines',
  initialState,
  reducers: {},
});

export default hotlinesSlice.reducer;
