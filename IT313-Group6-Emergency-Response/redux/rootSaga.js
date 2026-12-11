/**
 * ============================================================================
 * ROOT SAGA (redux/rootSaga.js)
 * ============================================================================
 *
 * Owner: @bargoearlgabriel22-design (Shared Foundation - Phase 1A)
 * Forks all feature sagas in parallel so each member's async workflows run
 * independently without touching this file during parallel development.
 */

import { all, fork } from 'redux-saga/effects';
import hotlinesSaga from './sagas/hotlinesSaga';
import emergencySaga from './sagas/emergencySaga';
import profileSaga from './sagas/profileSaga';
import iceContactsSaga from './sagas/iceContactsSaga';

export default function* rootSaga() {
  yield all([
    fork(hotlinesSaga),
    fork(emergencySaga),
    fork(profileSaga),
    fork(iceContactsSaga),
  ]);
}
