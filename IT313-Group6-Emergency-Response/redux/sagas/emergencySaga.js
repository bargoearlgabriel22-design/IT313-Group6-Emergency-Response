/**
 * ============================================================================
 * EMERGENCY REDUX-SAGA (redux/sagas/emergencySaga.js)
 * ============================================================================
 *
 * Owner: John Maverick Rosales
 * Purpose: Connects Redux emergency actions to Supabase CRUD operations in
 *          services/emergencyService.js using Redux-Saga effects.
 */

import { call, put, takeLatest } from 'redux-saga/effects';
import {
  createEmergencyReport,
  deleteEmergencyReport,
  fetchEmergencyReports,
  resolveEmergencyReport,
  updateEmergencyReport,
} from '../../services/emergencyService';
import {
  createEmergencyReportFailure,
  createEmergencyReportRequest,
  createEmergencyReportSuccess,
  deleteEmergencyReportFailure,
  deleteEmergencyReportRequest,
  deleteEmergencyReportSuccess,
  fetchEmergencyReportsFailure,
  fetchEmergencyReportsRequest,
  fetchEmergencyReportsSuccess,
  resolveEmergencyReportFailure,
  resolveEmergencyReportRequest,
  resolveEmergencyReportSuccess,
  updateEmergencyReportFailure,
  updateEmergencyReportRequest,
  updateEmergencyReportSuccess,
} from '../slices/emergencySlice';

function* handleFetchEmergencyReports() {
  try {
    const reports = yield call(fetchEmergencyReports);
    yield put(fetchEmergencyReportsSuccess(reports));
  } catch (error) {
    yield put(
      fetchEmergencyReportsFailure(
        error?.message || 'Failed to fetch emergency reports.'
      )
    );
  }
}

function* handleCreateEmergencyReport(action) {
  try {
    const created = yield call(createEmergencyReport, action.payload);
    yield put(createEmergencyReportSuccess(created));
  } catch (error) {
    yield put(
      createEmergencyReportFailure(
        error?.message || 'Failed to create emergency report.'
      )
    );
  }
}

function* handleUpdateEmergencyReport(action) {
  try {
    const { id, updates } = action.payload || {};
    const updated = yield call(updateEmergencyReport, id, updates);
    yield put(updateEmergencyReportSuccess(updated));
  } catch (error) {
    yield put(
      updateEmergencyReportFailure(
        error?.message || 'Failed to update emergency report.'
      )
    );
  }
}

function* handleResolveEmergencyReport(action) {
  try {
    const updated = yield call(resolveEmergencyReport, action.payload);
    yield put(resolveEmergencyReportSuccess(updated));
  } catch (error) {
    yield put(
      resolveEmergencyReportFailure(
        error?.message || 'Failed to resolve emergency report.'
      )
    );
  }
}

function* handleDeleteEmergencyReport(action) {
  try {
    const deletedId = yield call(deleteEmergencyReport, action.payload);
    yield put(deleteEmergencyReportSuccess(deletedId));
  } catch (error) {
    yield put(
      deleteEmergencyReportFailure(
        error?.message || 'Failed to delete emergency report.'
      )
    );
  }
}

export default function* emergencySaga() {
  yield takeLatest(fetchEmergencyReportsRequest.type, handleFetchEmergencyReports);
  yield takeLatest(createEmergencyReportRequest.type, handleCreateEmergencyReport);
  yield takeLatest(updateEmergencyReportRequest.type, handleUpdateEmergencyReport);
  yield takeLatest(resolveEmergencyReportRequest.type, handleResolveEmergencyReport);
  yield takeLatest(deleteEmergencyReportRequest.type, handleDeleteEmergencyReport);
}
