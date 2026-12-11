/**
 * ============================================================================
 * HOTLINES REDUX SAGA (redux/sagas/hotlinesSaga.js)
 * ============================================================================
 *
 * Owner: @bargoearlgabriel22-design
 * Layer: Asynchronous Side-Effects Middleware (Redux-Saga)
 *
 * Handles full CRUD (fetch, add, update, delete) for hotlines via hotlineService.
 */

import { call, put, takeLatest } from 'redux-saga/effects';
import {
  addHotline,
  deleteHotline,
  fetchHotlines,
  updateHotline,
} from '../../services/hotlineService';
import {
  addHotlineFailure,
  addHotlineRequest,
  addHotlineSuccess,
  deleteHotlineFailure,
  deleteHotlineRequest,
  deleteHotlineSuccess,
  fetchHotlinesFailure,
  fetchHotlinesRequest,
  fetchHotlinesSuccess,
  updateHotlineFailure,
  updateHotlineRequest,
  updateHotlineSuccess,
} from '../slices/hotlinesSlice';

function* handleFetchHotlines() {
  try {
    const result = yield call(fetchHotlines);
    yield put(fetchHotlinesSuccess(result));
  } catch (error) {
    yield put(fetchHotlinesFailure(error?.message || 'Unable to fetch hotlines.'));
  }
}

function* handleAddHotline(action) {
  try {
    const inserted = yield call(addHotline, action.payload);
    yield put(addHotlineSuccess(inserted));
  } catch (error) {
    yield put(addHotlineFailure(error?.message || 'Unable to add hotline.'));
  }
}

function* handleUpdateHotline(action) {
  try {
    const { id, updates } = action.payload || {};
    const updated = yield call(updateHotline, id, updates);
    yield put(updateHotlineSuccess(updated));
  } catch (error) {
    yield put(updateHotlineFailure(error?.message || 'Unable to update hotline.'));
  }
}

function* handleDeleteHotline(action) {
  try {
    const deletedId = yield call(deleteHotline, action.payload);
    yield put(deleteHotlineSuccess(deletedId));
  } catch (error) {
    yield put(deleteHotlineFailure(error?.message || 'Unable to delete hotline.'));
  }
}

export default function* hotlinesSaga() {
  yield takeLatest(fetchHotlinesRequest.type, handleFetchHotlines);
  yield takeLatest(addHotlineRequest.type, handleAddHotline);
  yield takeLatest(updateHotlineRequest.type, handleUpdateHotline);
  yield takeLatest(deleteHotlineRequest.type, handleDeleteHotline);
}
