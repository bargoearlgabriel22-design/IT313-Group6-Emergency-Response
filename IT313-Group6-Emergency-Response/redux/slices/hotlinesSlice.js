/**
 * ============================================================================
 * HOTLINES REDUX SLICE (redux/slices/hotlinesSlice.js)
 * ============================================================================
 *
 * Owner: @bargoearlgabriel22-design
 * Layer: State Management (Redux Reducer & Action Creators)
 *
 * Manages full CRUD for Emergency Hotlines synced with Supabase + global
 * community readiness status ('SAFE' | 'STANDBY' | 'EMERGENCY').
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

    // --- Update Hotline ---
    updateHotlineRequest(state) {
      state.adding = true;
      state.error = null;
    },
    updateHotlineSuccess(state, action) {
      state.adding = false;
      const updated = action.payload;
      if (updated) {
        if (state.dataSource === 'fallback') {
          state.items = [updated];
          state.dataSource = 'supabase';
        } else {
          const exists = state.items.some((item) => item.id === updated.id);
          state.items = exists
            ? state.items.map((item) => (item.id === updated.id ? updated : item))
            : [...state.items, updated];
        }
      }
      state.error = null;
    },
    updateHotlineFailure(state, action) {
      state.adding = false;
      state.error = action.payload || 'Failed to update hotline.';
    },

    // --- Delete Hotline ---
    deleteHotlineRequest(state) {
      state.loading = true;
      state.error = null;
    },
    deleteHotlineSuccess(state, action) {
      state.loading = false;
      const deletedId = action.payload;
      state.items = state.items.filter((item) => item.id !== deletedId);
      state.error = null;
    },
    deleteHotlineFailure(state, action) {
      state.loading = false;
      state.error = action.payload || 'Failed to delete hotline.';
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
  updateHotlineRequest,
  updateHotlineSuccess,
  updateHotlineFailure,
  deleteHotlineRequest,
  deleteHotlineSuccess,
  deleteHotlineFailure,
  setCommunityStatus,
  clearHotlinesError,
} = hotlinesSlice.actions;

export default hotlinesSlice.reducer;
