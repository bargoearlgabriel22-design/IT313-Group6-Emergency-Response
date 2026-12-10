import { call, put, takeLatest } from 'redux-saga/effects';
import { fetchUserProfile, upsertUserProfile } from '../../services/profileService';
import {
  fetchProfileFailure,
  fetchProfileRequest,
  fetchProfileSuccess,
  saveProfileFailure,
  saveProfileRequest,
  saveProfileSuccess,
} from '../slices/profileSlice';

function* handleFetchProfile() {
  try {
    const profile = yield call(fetchUserProfile);
    yield put(fetchProfileSuccess(profile));
  } catch (error) {
    yield put(
      fetchProfileFailure(error?.message || 'Unable to fetch profile from Supabase.')
    );
  }
}

function* handleSaveProfile(action) {
  try {
    const savedProfile = yield call(upsertUserProfile, action.payload);
    yield put(saveProfileSuccess(savedProfile));
  } catch (error) {
    yield put(
      saveProfileFailure(error?.message || 'Unable to save profile to Supabase.')
    );
  }
}

export default function* profileSaga() {
  yield takeLatest(fetchProfileRequest.type, handleFetchProfile);
  yield takeLatest(saveProfileRequest.type, handleSaveProfile);
}
