/**
 * ============================================================================
 * ROOT REDUCER (redux/rootReducer.js)
 * ============================================================================
 *
 * Owner: @bargoearlgabriel22-design (Shared Foundation - Phase 1A)
 * Combines all feature slices into a single Redux state tree:
 *  - hotlines  (@bargoearlgabriel22-design)
 *  - emergency (John Maverick Rosales)
 *  - profile   (@jeroldsantua00)
 */

import { combineReducers } from '@reduxjs/toolkit';
import hotlinesReducer from './slices/hotlinesSlice';
import emergencyReducer from './slices/emergencySlice';
import profileReducer from './slices/profileSlice';

const rootReducer = combineReducers({
  hotlines: hotlinesReducer,
  emergency: emergencyReducer,
  profile: profileReducer,
});

export default rootReducer;
