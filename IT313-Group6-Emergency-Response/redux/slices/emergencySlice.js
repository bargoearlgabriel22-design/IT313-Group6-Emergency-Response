/**
 * ============================================================================
 * EMERGENCY REDUX SLICE (redux/slices/emergencySlice.js)
 * ============================================================================
 *
 * Owner: John Maverick Rosales
 * Purpose: Manages emergency_reports state, active SOS broadcast, loading/
 *          submitting flags, and error state.
 */

import { createSlice } from '@reduxjs/toolkit';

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
  reducers: {
    // Fetch all emergency reports
    fetchEmergencyReportsRequest: (state) => {
      state.loading = true;
      state.error = null;
    },
    fetchEmergencyReportsSuccess: (state, action) => {
      state.loading = false;
      const list = Array.isArray(action.payload) ? action.payload : [];
      state.reports = list;
      state.activeReport = list.find((report) => report.status === 'ACTIVE') || null;
    },
    fetchEmergencyReportsFailure: (state, action) => {
      state.loading = false;
      state.error = action.payload || 'Failed to fetch emergency reports.';
    },

    // Create new emergency report (broadcast SOS)
    createEmergencyReportRequest: (state) => {
      state.submitting = true;
      state.error = null;
    },
    createEmergencyReportSuccess: (state, action) => {
      state.submitting = false;
      const created = action.payload;
      if (created) {
        state.activeReport = created;
        state.reports = [
          created,
          ...state.reports.filter((report) => report.id !== created.id),
        ];
      }
    },
    createEmergencyReportFailure: (state, action) => {
      state.submitting = false;
      state.error = action.payload || 'Failed to create emergency report.';
    },

    // Update emergency report details (notes, severity, category)
    updateEmergencyReportRequest: (state) => {
      state.submitting = true;
      state.error = null;
    },
    updateEmergencyReportSuccess: (state, action) => {
      state.submitting = false;
      const updated = action.payload;
      if (updated) {
        state.reports = state.reports.map((report) =>
          report.id === updated.id ? updated : report
        );
        if (state.activeReport?.id === updated.id) {
          state.activeReport = updated;
        }
      }
    },
    updateEmergencyReportFailure: (state, action) => {
      state.submitting = false;
      state.error = action.payload || 'Failed to update emergency report.';
    },

    // Resolve active emergency report (cancel/deactivate SOS)
    resolveEmergencyReportRequest: (state) => {
      state.submitting = true;
      state.error = null;
    },
    resolveEmergencyReportSuccess: (state, action) => {
      state.submitting = false;
      const updated = action.payload;
      if (updated) {
        state.reports = state.reports.map((report) =>
          report.id === updated.id ? updated : report
        );
        if (state.activeReport?.id === updated.id) {
          state.activeReport = null;
        }
      }
    },
    resolveEmergencyReportFailure: (state, action) => {
      state.submitting = false;
      state.error = action.payload || 'Failed to resolve emergency report.';
    },

    // Delete emergency report
    deleteEmergencyReportRequest: (state) => {
      state.submitting = true;
      state.error = null;
    },
    deleteEmergencyReportSuccess: (state, action) => {
      state.submitting = false;
      const deletedId = action.payload;
      state.reports = state.reports.filter((report) => report.id !== deletedId);
      if (state.activeReport?.id === deletedId) {
        state.activeReport = null;
      }
    },
    deleteEmergencyReportFailure: (state, action) => {
      state.submitting = false;
      state.error = action.payload || 'Failed to delete emergency report.';
    },

    // Clear error state
    clearEmergencyError: (state) => {
      state.error = null;
    },
  },
});

export const {
  fetchEmergencyReportsRequest,
  fetchEmergencyReportsSuccess,
  fetchEmergencyReportsFailure,
  createEmergencyReportRequest,
  createEmergencyReportSuccess,
  createEmergencyReportFailure,
  updateEmergencyReportRequest,
  updateEmergencyReportSuccess,
  updateEmergencyReportFailure,
  resolveEmergencyReportRequest,
  resolveEmergencyReportSuccess,
  resolveEmergencyReportFailure,
  deleteEmergencyReportRequest,
  deleteEmergencyReportSuccess,
  deleteEmergencyReportFailure,
  clearEmergencyError,
} = emergencySlice.actions;

export default emergencySlice.reducer;
