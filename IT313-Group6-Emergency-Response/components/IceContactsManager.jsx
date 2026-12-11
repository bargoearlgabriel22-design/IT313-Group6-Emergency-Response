/**
 * ============================================================================
 * ICE CONTACTS CRUD MANAGER (components/IceContactsManager.jsx)
 * ============================================================================
 *
 * Owner: @bargoearlgabriel22-design
 * Purpose: Reusable full-CRUD panel for In Case of Emergency (ICE) contacts,
 *          connected to Redux (`iceContactsSlice`), Redux-Saga (`iceContactsSaga`),
 *          and Supabase (`ice_contacts` table with AsyncStorage fallback).
 */

import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import EmergencyContact from './EmergencyContact';
import { callPhoneNumber, sendEmergencySms } from '../services/communication';
import {
  addIceContactRequest,
  clearIceContactsError,
  deleteIceContactRequest,
  fetchIceContactsRequest,
  updateIceContactRequest,
} from '../redux/slices/iceContactsSlice';

export default function IceContactsManager({
  title = 'Primary Emergency Contacts (ICE)',
}) {
  const dispatch = useDispatch();
  const { items, dataSource, loading, saving, error } = useSelector(
    (state) => state.iceContacts
  );

  // Local Form State (useState)
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [relationship, setRelationship] = useState('');
  const [isPrimary, setIsPrimary] = useState(false);

  // Fetch ICE contacts on mount (useEffect)
  useEffect(() => {
    dispatch(fetchIceContactsRequest());
  }, [dispatch]);

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setPhone('');
    setRelationship('');
    setIsPrimary(false);
    setShowForm(false);
  };

  const handleOpenAdd = () => {
    if (showForm && !editingId) {
      resetForm();
      return;
    }
    setEditingId(null);
    setName('');
    setPhone('');
    setRelationship('');
    setIsPrimary(items.length === 0);
    setShowForm(true);
  };

  const handleOpenEdit = (contact) => {
    setEditingId(contact.id);
    setName(contact.name || '');
    setPhone(contact.phone || '');
    setRelationship(contact.relationship || '');
    setIsPrimary(Boolean(contact.is_primary));
    setShowForm(true);
  };

  const handleSubmit = () => {
    if (!name.trim() || !phone.trim()) {
      Alert.alert('Missing Fields', 'Please enter both contact name and phone number.');
      return;
    }

    const payload = {
      name: name.trim(),
      phone: phone.trim(),
      relationship: relationship.trim() || 'Family / Guardian',
      is_primary: isPrimary,
    };

    if (editingId) {
      dispatch(updateIceContactRequest({ id: editingId, updates: payload }));
    } else {
      dispatch(addIceContactRequest(payload));
    }

    resetForm();
  };

  const handleDelete = (contact) => {
    if (Platform.OS === 'web') {
      const ok =
        typeof window !== 'undefined' && typeof window.confirm === 'function'
          ? window.confirm(`Delete ICE contact "${contact.name}"?`)
          : true;
      if (ok) dispatch(deleteIceContactRequest(contact.id));
      return;
    }

    Alert.alert(
      'Delete ICE Contact',
      `Are you sure you want to delete ${contact.name}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => dispatch(deleteIceContactRequest(contact.id)),
        },
      ]
    );
  };

  const handleCall = (contact) => {
    callPhoneNumber(contact.name, contact.phone);
  };

  const handleAlert = (contact) => {
    sendEmergencySms(contact.name, contact.phone, {
      category: 'ICE EMERGENCY',
      severity: 'CRITICAL',
      notes: 'I need immediate assistance. Please contact me right away.',
    });
  };

  return (
    <View style={styles.container}>
      {/* Row 1: Title + Data Source Badge */}
      <View style={styles.titleRow}>
        <Text style={styles.sectionTitle}>{title}</Text>
        <Text style={styles.sourceBadge}>
          {dataSource === 'supabase' ? '☁️ Supabase' : '📦 Local'}
        </Text>
      </View>

      {/* Row 2: Dedicated Action Buttons Bar (Always visible on all screen sizes) */}
      <View style={styles.actionBar}>
        <TouchableOpacity
          style={styles.syncBtn}
          onPress={() => dispatch(fetchIceContactsRequest())}
          disabled={loading}
          activeOpacity={0.75}
        >
          <Text style={styles.syncBtnText}>
            {loading ? '⏳ Syncing...' : '↻ Sync ICE'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.addBtn, showForm && !editingId && styles.addBtnClose]}
          onPress={handleOpenAdd}
          activeOpacity={0.75}
        >
          <Text style={styles.addBtnText}>
            {showForm && !editingId ? '✕ Close Form' : '+ Add ICE Contact'}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Error Banner */}
      {error ? (
        <TouchableOpacity
          style={styles.errorBanner}
          onPress={() => dispatch(clearIceContactsError())}
        >
          <Text style={styles.errorText}>⚠️ {error} (Tap to dismiss)</Text>
        </TouchableOpacity>
      ) : null}

      {/* Inline Add / Edit Form */}
      {showForm ? (
        <View style={styles.formCard}>
          <Text style={styles.formTitle}>
            {editingId ? '✏️ Edit ICE Contact' : '➕ Add New ICE Contact'}
          </Text>

          <TextInput
            style={styles.input}
            placeholder="Full Name (e.g., Maria Dela Cruz)"
            placeholderTextColor="#94A3B8"
            value={name}
            onChangeText={setName}
          />
          <TextInput
            style={styles.input}
            placeholder="Phone Number (e.g., 0917-123-4567)"
            placeholderTextColor="#94A3B8"
            keyboardType="phone-pad"
            value={phone}
            onChangeText={setPhone}
          />
          <TextInput
            style={styles.input}
            placeholder="Relationship (e.g., Parent, Sibling, Spouse)"
            placeholderTextColor="#94A3B8"
            value={relationship}
            onChangeText={setRelationship}
          />

          <TouchableOpacity
            style={[styles.primaryToggle, isPrimary && styles.primaryToggleActive]}
            onPress={() => setIsPrimary((prev) => !prev)}
            activeOpacity={0.75}
          >
            <Text
              style={[
                styles.primaryToggleText,
                isPrimary && styles.primaryToggleTextActive,
              ]}
            >
              {isPrimary ? '⭐ Primary ICE Contact (Selected)' : '☆ Set as Primary ICE Contact'}
            </Text>
          </TouchableOpacity>

          <View style={styles.formBtnRow}>
            <TouchableOpacity
              style={styles.cancelFormBtn}
              onPress={resetForm}
              activeOpacity={0.75}
            >
              <Text style={styles.cancelFormBtnText}>Cancel</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.saveFormBtn, saving && styles.disabledBtn]}
              onPress={handleSubmit}
              disabled={saving}
              activeOpacity={0.75}
            >
              {saving ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Text style={styles.saveFormBtnText}>
                  {editingId ? '💾 Update Contact' : '💾 Save ICE Contact'}
                </Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      ) : null}

      {/* Loading / Empty / Contact List */}
      {loading && items.length === 0 ? (
        <View style={styles.loadingBox}>
          <ActivityIndicator size="small" color="#DC2626" />
          <Text style={styles.loadingText}>Loading ICE contacts...</Text>
        </View>
      ) : items.length === 0 ? (
        <View style={styles.emptyBox}>
          <Text style={styles.emptyText}>
            No ICE contacts yet. Tap "+ Add ICE Contact" to add one.
          </Text>
        </View>
      ) : (
        items.map((contact) => (
          <EmergencyContact
            key={String(contact.id)}
            name={contact.is_primary ? `⭐ ${contact.name}` : contact.name}
            relationship={contact.relationship || 'Family / Guardian'}
            phone={contact.phone}
            availability={
              contact.availability ||
              (contact.is_primary
                ? 'Primary In Case of Emergency (ICE)'
                : 'Secondary ICE Contact')
            }
            icon="👤"
            onCall={() => handleCall(contact)}
            onMessage={() => handleAlert(contact)}
            onEdit={() => handleOpenEdit(contact)}
            onDelete={() => handleDelete(contact)}
          />
        ))
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 8,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#475569',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  sourceBadge: {
    fontSize: 10,
    fontWeight: '700',
    color: '#0369A1',
    backgroundColor: '#E0F2FE',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  actionBar: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 10,
  },
  syncBtn: {
    backgroundColor: '#E2E8F0',
    paddingVertical: 9,
    paddingHorizontal: 14,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  syncBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#334155',
  },
  addBtn: {
    flex: 1,
    backgroundColor: '#0F172A',
    paddingVertical: 9,
    paddingHorizontal: 14,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addBtnClose: {
    backgroundColor: '#475569',
  },
  addBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  errorBanner: {
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FCA5A5',
    borderRadius: 8,
    padding: 8,
    marginBottom: 8,
  },
  errorText: {
    fontSize: 11,
    color: '#B91C1C',
    fontWeight: '600',
  },
  formCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 12,
    marginBottom: 10,
    borderWidth: 1.5,
    borderColor: '#94A3B8',
  },
  formTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 8,
  },
  input: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 12,
    color: '#0F172A',
    marginBottom: 8,
  },
  primaryToggle: {
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 10,
    marginBottom: 10,
    alignItems: 'center',
  },
  primaryToggleActive: {
    backgroundColor: '#FEF3C7',
    borderColor: '#F59E0B',
  },
  primaryToggleText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#475569',
  },
  primaryToggleTextActive: {
    color: '#92400E',
  },
  formBtnRow: {
    flexDirection: 'row',
    gap: 8,
  },
  cancelFormBtn: {
    backgroundColor: '#E2E8F0',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelFormBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#334155',
  },
  saveFormBtn: {
    flex: 1,
    backgroundColor: '#16A34A',
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveFormBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },
  disabledBtn: {
    opacity: 0.6,
  },
  loadingBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
  },
  loadingText: {
    fontSize: 12,
    color: '#64748B',
    fontWeight: '600',
  },
  emptyBox: {
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    padding: 14,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  emptyText: {
    fontSize: 12,
    color: '#64748B',
    fontWeight: '600',
    textAlign: 'center',
  },
});
