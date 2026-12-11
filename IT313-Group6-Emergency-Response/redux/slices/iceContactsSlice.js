/**
 * ============================================================================
 * ICE CONTACTS REDUX SLICE (redux/slices/iceContactsSlice.js)
 * ============================================================================
 *
 * Owner: @bargoearlgabriel22-design
 * Layer: State Management (Redux Reducer & Action Creators)
 *
 * Manages full CRUD (Create, Read, Update, Delete) for In Case of Emergency
 * (ICE) contacts synced across Dashboard, Emergency, and Profile screens.
 */

import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  items: [],
  dataSource: 'local', // 'local' | 'supabase'
  loading: false,
  saving: false,
  error: null,
};

const iceContactsSlice = createSlice({
  name: 'iceContacts',
  initialState,
  reducers: {
    // --- Fetch ---
    fetchIceContactsRequest(state) {
      state.loading = true;
      state.error = null;
    },
    fetchIceContactsSuccess(state, action) {
      state.loading = false;
      state.items = Array.isArray(action.payload?.data) ? action.payload.data : [];
      state.dataSource = action.payload?.source || 'supabase';
      state.error = null;
    },
    fetchIceContactsFailure(state, action) {
      state.loading = false;
      state.error = action.payload || 'Failed to load ICE contacts.';
    },

    // --- Add ---
    addIceContactRequest(state) {
      state.saving = true;
      state.error = null;
    },
    addIceContactSuccess(state, action) {
      state.saving = false;
      const created = action.payload?.contact;
      const source = action.payload?.source || state.dataSource;
      state.dataSource = source;
      if (created) {
        if (created.is_primary) {
          state.items = [created, ...state.items];
        } else {
          state.items.push(created);
        }
      }
      state.error = null;
    },
    addIceContactFailure(state, action) {
      state.saving = false;
      state.error = action.payload || 'Failed to add ICE contact.';
    },

    // --- Update ---
    updateIceContactRequest(state) {
      state.saving = true;
      state.error = null;
    },
    updateIceContactSuccess(state, action) {
      state.saving = false;
      const updated = action.payload?.contact;
      if (action.payload?.source) {
        state.dataSource = action.payload.source;
      }
      if (updated) {
        state.items = state.items.map((item) =>
          item.id === updated.id ? updated : item
        );
      }
      state.error = null;
    },
    updateIceContactFailure(state, action) {
      state.saving = false;
      state.error = action.payload || 'Failed to update ICE contact.';
    },

    // --- Delete ---
    deleteIceContactRequest(state) {
      state.loading = true;
      state.error = null;
    },
    deleteIceContactSuccess(state, action) {
      state.loading = false;
      const deletedId = action.payload;
      state.items = state.items.filter((item) => item.id !== deletedId);
      state.error = null;
    },
    deleteIceContactFailure(state, action) {
      state.loading = false;
      state.error = action.payload || 'Failed to delete ICE contact.';
    },

    clearIceContactsError(state) {
      state.error = null;
    },
  },
});

export const {
  fetchIceContactsRequest,
  fetchIceContactsSuccess,
  fetchIceContactsFailure,
  addIceContactRequest,
  addIceContactSuccess,
  addIceContactFailure,
  updateIceContactRequest,
  updateIceContactSuccess,
  updateIceContactFailure,
  deleteIceContactRequest,
  deleteIceContactSuccess,
  deleteIceContactFailure,
  clearIceContactsError,
} = iceContactsSlice.actions;

export default iceContactsSlice.reducer;
