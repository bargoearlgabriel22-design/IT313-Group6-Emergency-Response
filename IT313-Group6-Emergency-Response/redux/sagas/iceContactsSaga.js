/**
 * ============================================================================
 * ICE CONTACTS REDUX SAGA (redux/sagas/iceContactsSaga.js)
 * ============================================================================
 *
 * Owner: @bargoearlgabriel22-design
 * Layer: Asynchronous Side-Effects Middleware (Redux-Saga)
 *
 * Handles full CRUD for ICE Contacts via services/iceContactService.js.
 */

import { call, put, takeLatest } from 'redux-saga/effects';
import {
  addIceContact,
  deleteIceContact,
  fetchIceContacts,
  updateIceContact,
} from '../../services/iceContactService';
import {
  addIceContactFailure,
  addIceContactRequest,
  addIceContactSuccess,
  deleteIceContactFailure,
  deleteIceContactRequest,
  deleteIceContactSuccess,
  fetchIceContactsFailure,
  fetchIceContactsRequest,
  fetchIceContactsSuccess,
  updateIceContactFailure,
  updateIceContactRequest,
  updateIceContactSuccess,
} from '../slices/iceContactsSlice';

function* handleFetchIceContacts() {
  try {
    const result = yield call(fetchIceContacts);
    yield put(fetchIceContactsSuccess(result));
  } catch (error) {
    yield put(fetchIceContactsFailure(error?.message || 'Unable to load ICE contacts.'));
  }
}

function* handleAddIceContact(action) {
  try {
    const result = yield call(addIceContact, action.payload);
    yield put(addIceContactSuccess(result));
  } catch (error) {
    yield put(addIceContactFailure(error?.message || 'Unable to add ICE contact.'));
  }
}

function* handleUpdateIceContact(action) {
  try {
    const { id, updates } = action.payload || {};
    const result = yield call(updateIceContact, id, updates);
    yield put(updateIceContactSuccess(result));
  } catch (error) {
    yield put(updateIceContactFailure(error?.message || 'Unable to update ICE contact.'));
  }
}

function* handleDeleteIceContact(action) {
  try {
    const deletedId = yield call(deleteIceContact, action.payload);
    yield put(deleteIceContactSuccess(deletedId));
  } catch (error) {
    yield put(deleteIceContactFailure(error?.message || 'Unable to delete ICE contact.'));
  }
}

export default function* iceContactsSaga() {
  yield takeLatest(fetchIceContactsRequest.type, handleFetchIceContacts);
  yield takeLatest(addIceContactRequest.type, handleAddIceContact);
  yield takeLatest(updateIceContactRequest.type, handleUpdateIceContact);
  yield takeLatest(deleteIceContactRequest.type, handleDeleteIceContact);
}
