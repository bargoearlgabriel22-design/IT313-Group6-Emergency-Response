/**
 * ============================================================================
 * HOTLINES REDUX SLICE (redux/slices/hotlinesSlice.js)
 * ============================================================================
 *
 * Owner: @bargoearlgabriel22-design (Branch: feature/final-bargo-dashboard)
 * Layer: State Management (Redux Reducer & Action Creators)
 *
 * Manages:
 *  - Emergency hotlines directory synced with Supabase
 *  - Global community readiness status ('SAFE' | 'STANDBY' | 'EMERGENCY')
 *  - Loading, adding, and error states for async Saga operations
 */

import { createSlice } from '@reduxjs/toolkit';

const STATUS_LABELS = {
  SAFE: 'All Systems Operational',
  STANDBY: 'Heightened Alert / Standby Mode',
  EMERGENCY: 'Active Emergency Mode Triggered',
};

const initialState = {
  items: [],
  communityStatus: 'SAFE',
  readinessLabel: STATUS_LABELS.SAFE,
  dataSource: 'local', // 'local' | 'fallback' | 'supabase'
  loading: false,
  adding: false,
  error: null,
};

const hotlinesSlice = createSlice({
  name: 'hotlines',
  initialState,
  reducers: {
    // --- Fetch Hotlines ---
    fetchHotlinesRequest(state) {
      state.loading = true;
      state.error = null;
    },
    fetchHotlinesSuccess(state, action) {
      state.loading = false;
      state.items = action.payload.data || [];
      state.dataSource = action.payload.source || 'supabase';
      state.error = null;
    },
    fetchHotlinesFailure(state, action) {
      state.loading = false;
      state.error = action.payload || 'Failed to load hotlines.';
    },

    // --- Add Hotline ---
    addHotlineRequest(state) {
      state.adding = true;
      state.error = null;
    },
    addHotlineSuccess(state, action) {
      state.adding = false;
      // If previously showing fallback defaults, replace with real Supabase list + new row
      if (state.dataSource === 'fallback') {
        state.items = [action.payload];
      } else {
        state.items.push(action.payload);
      }
      state.dataSource = 'supabase';
      state.error = null;
    },
    addHotlineFailure(state, action) {
      state.adding = false;
      state.error = action.payload || 'Failed to add hotline.';
    },

    // --- Global Community Status ---
    setCommunityStatus(state, action) {
      const nextStatus = action.payload;
      state.communityStatus = nextStatus;
      state.readinessLabel = STATUS_LABELS[nextStatus] || STATUS_LABELS.SAFE;
    },

    clearHotlinesError(state) {
      state.error = null;
    },
  },
});

export const {
  fetchHotlinesRequest,
  fetchHotlinesSuccess,
  fetchHotlinesFailure,
  addHotlineRequest,
  addHotlineSuccess,
  addHotlineFailure,
  setCommunityStatus,
  clearHotlinesError,
} = hotlinesSlice.actions;

export default hotlinesSlice.reducer;
