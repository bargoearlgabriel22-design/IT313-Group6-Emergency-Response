/**
 * ============================================================================
 * HOTLINES REDUX SAGA (redux/sagas/hotlinesSaga.js)
 * ============================================================================
 *
 * Owner: @bargoearlgabriel22-design (Branch: feature/final-bargo-dashboard)
 * Layer: Asynchronous Side-Effects Middleware (Redux-Saga)
 *
 * Intercepts Redux request actions using `takeLatest`, delegates database I/O
 * to `services/hotlineService.js` via `call`, and dispatches success/failure
 * actions back to `hotlinesSlice` via `put`.
 */

import { call, put, takeLatest } from 'redux-saga/effects';
import { addHotline, fetchHotlines } from '../../services/hotlineService';
import {
  addHotlineFailure,
  addHotlineRequest,
  addHotlineSuccess,
  fetchHotlinesFailure,
  fetchHotlinesRequest,
  fetchHotlinesSuccess,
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

export default function* hotlinesSaga() {
  yield takeLatest(fetchHotlinesRequest.type, handleFetchHotlines);
  yield takeLatest(addHotlineRequest.type, handleAddHotline);
}
