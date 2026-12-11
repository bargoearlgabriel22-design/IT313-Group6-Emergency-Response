import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Platform,
  RefreshControl,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useDispatch, useSelector } from 'react-redux';

// Reusable Presentation Components (@bargoearlgabriel22-design & @caballeroxyradnash03-coder)
import EmergencyButton from '../components/EmergencyButton';
import StatusCard from '../components/StatusCard';
import EmergencyContact from '../components/EmergencyContact';
import LocationCard from '../components/LocationCard';
import SupabaseStatusBadge from '../components/SupabaseStatusBadge';
import IceContactsManager from '../components/IceContactsManager';

// Redux Actions (@bargoearlgabriel22-design & @jeroldsantua00)
import {
  addHotlineRequest,
  clearHotlinesError,
  deleteHotlineRequest,
  fetchHotlinesRequest,
  setCommunityStatus,
  updateHotlineRequest,
} from '../redux/slices/hotlinesSlice';
import { fetchProfileRequest } from '../redux/slices/profileSlice';
import { fetchEmergencyReportsRequest } from '../redux/slices/emergencySlice';
import { fetchIceContactsRequest } from '../redux/slices/iceContactsSlice';
import { callPhoneNumber, sendEmergencySms } from '../services/communication';

/**
 * ============================================================================
 * HOME / DASHBOARD SCREEN (app/dashboard.jsx)
 * ============================================================================
 *
 * Owner: @bargoearlgabriel22-design
 * Purpose: Central command and status monitoring dashboard for community members.
 *
 * Final PIT Architecture Integration:
 *  - Redux + Redux-Saga + Service Layer + Supabase full CRUD for BOTH
 *    Quick Emergency Hotlines (`hotlines`) and ICE Emergency Contacts (`ice_contacts`).
 *  - useEffect: Triggers initial fetches on mount.
 *  - useState: Manages category filters and inline Add/Edit forms cleanly.
 */
export default function DashboardScreen() {
  const router = useRouter();
  const dispatch = useDispatch();

  // ----------------------------------------------------
  // Global Redux State (hotlines)
  // ----------------------------------------------------
  const {
    items: hotlines,
    communityStatus: currentStatus,
    readinessLabel,
    dataSource,
    loading,
    adding,
    error,
  } = useSelector((state) => state.hotlines);
  const activeSosReport = useSelector((state) => state.emergency?.activeReport);

  // Auto-sync Dashboard status whenever an SOS broadcast is active on Emergency screen
  const effectiveStatus = activeSosReport ? 'EMERGENCY' : currentStatus;
  const effectiveReadinessLabel = activeSosReport
    ? `Active SOS: ${activeSosReport.category} (${activeSosReport.severity}) — Tap to manage`
    : readinessLabel;

  // ----------------------------------------------------
  // Local Component State (useState)
  // ----------------------------------------------------
  const [activeCategory, setActiveCategory] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingHotlineId, setEditingHotlineId] = useState(null);
  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newRole, setNewRole] = useState('');
  const [newCategory, setNewCategory] = useState('POLICE');

  // ----------------------------------------------------
  // Side Effect (useEffect) — Fetch Hotlines, Profile & Active SOS on Mount
  // ----------------------------------------------------
  useEffect(() => {
    dispatch(fetchHotlinesRequest());
    dispatch(fetchProfileRequest());
    dispatch(fetchEmergencyReportsRequest());
  }, [dispatch]);

  const handlePullRefresh = () => {
    setRefreshing(true);
    dispatch(fetchHotlinesRequest());
    dispatch(fetchProfileRequest());
    dispatch(fetchIceContactsRequest());
    dispatch(fetchEmergencyReportsRequest());
    setTimeout(() => setRefreshing(false), 600);
  };

  // Filter hotlines by local `activeCategory` and `searchQuery` state
  const filteredHotlines = hotlines.filter((item) => {
    const matchesCategory =
      activeCategory === 'ALL' || item.category === activeCategory;
    if (!matchesCategory) return false;
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    const haystack = `${item.name || ''} ${item.role || ''} ${item.phone || ''} ${item.category || ''}`.toLowerCase();
    return haystack.includes(q);
  });

  // ----------------------------------------------------
  // UI Event Handlers
  // ----------------------------------------------------
  const handleNavigateToEmergency = () => {
    try {
      router.push('/emergency');
    } catch {
      Alert.alert('Navigation', 'Navigating to Emergency Response Screen...');
    }
  };

  const handleStatusToggle = () => {
    if (activeSosReport) {
      handleNavigateToEmergency();
      return;
    }
    if (currentStatus === 'SAFE') {
      dispatch(setCommunityStatus('STANDBY'));
      Alert.alert('Status Updated', 'Community readiness set to STANDBY.');
    } else if (currentStatus === 'STANDBY') {
      dispatch(setCommunityStatus('EMERGENCY'));
      Alert.alert('Emergency Mode', 'Status switched to ACTIVE EMERGENCY.');
    } else {
      dispatch(setCommunityStatus('SAFE'));
      Alert.alert('Status Reset', 'Status returned to SAFE.');
    }
  };

  const resetHotlineForm = () => {
    setEditingHotlineId(null);
    setNewName('');
    setNewPhone('');
    setNewRole('');
    setNewCategory('POLICE');
    setShowAddForm(false);
  };

  const handleOpenAddHotline = () => {
    if (showAddForm && !editingHotlineId) {
      resetHotlineForm();
      return;
    }
    setEditingHotlineId(null);
    setNewName('');
    setNewPhone('');
    setNewRole('');
    setNewCategory('POLICE');
    setShowAddForm(true);
  };

  const handleOpenEditHotline = (contact) => {
    setEditingHotlineId(contact.id);
    setNewName(contact.name || '');
    setNewPhone(contact.phone || '');
    setNewRole(contact.role || '');
    setNewCategory((contact.category || 'POLICE').toUpperCase());
    setShowAddForm(true);
  };

  const handleHotlineSubmit = () => {
    if (!newName.trim() || !newPhone.trim()) {
      Alert.alert('Missing Fields', 'Please enter both a hotline name and phone number.');
      return;
    }

    const payload = {
      name: newName.trim(),
      phone: newPhone.trim(),
      role: newRole.trim() || 'Community Response Unit',
      category: newCategory,
    };

    if (editingHotlineId) {
      dispatch(updateHotlineRequest({ id: editingHotlineId, updates: payload }));
    } else {
      dispatch(addHotlineRequest(payload));
    }

    resetHotlineForm();
  };

  const handleDeleteHotline = (contact) => {
    if (Platform.OS === 'web') {
      const confirmed =
        typeof window !== 'undefined' && typeof window.confirm === 'function'
          ? window.confirm(`Delete hotline "${contact.name}"?`)
          : true;
      if (confirmed) {
        dispatch(deleteHotlineRequest(contact.id));
      }
      return;
    }

    Alert.alert(
      'Delete Hotline',
      `Are you sure you want to delete "${contact.name}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => dispatch(deleteHotlineRequest(contact.id)),
        },
      ]
    );
  };

  const handleCallAction = (name, phone) => {
    callPhoneNumber(name, phone);
  };

  const handleAlertAction = (name, phone) => {
    sendEmergencySms(name, phone, {
      category: activeSosReport?.category || 'EMERGENCY',
      severity: activeSosReport?.severity || 'CRITICAL',
      notes: activeSosReport?.notes || 'Requesting immediate emergency response.',
      latitude: activeSosReport?.latitude ?? null,
      longitude: activeSosReport?.longitude ?? null,
    });
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" backgroundColor="#0F172A" />
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing || loading}
            onRefresh={handlePullRefresh}
            colors={['#DC2626']}
          />
        }
      >
        {/* App Title & Community Greeting */}
        <View style={styles.header}>
          <View style={styles.headerTextWrap}>
            <Text style={styles.appTitle}>Community Response</Text>
            <Text style={styles.appSubtitle}>Emergency Assistance Assistant</Text>
          </View>
          <View
            style={[
              styles.statusPill,
              effectiveStatus === 'SAFE' && styles.pillSafe,
              effectiveStatus === 'STANDBY' && styles.pillStandby,
              effectiveStatus === 'EMERGENCY' && styles.pillDanger,
            ]}
          >
            <Text style={styles.statusPillText}>
              {effectiveStatus === 'SAFE' && '🟢 SAFE'}
              {effectiveStatus === 'STANDBY' && '🟡 STANDBY'}
              {effectiveStatus === 'EMERGENCY' && '🔴 EMERGENCY'}
            </Text>
          </View>
        </View>

        {/* Live Supabase Connection Health Badge (@caballeroxyradnash03-coder) */}
        <SupabaseStatusBadge style={styles.supabaseBadge} />

        {/* Primary High-Priority SOS Action Button */}
        <View style={styles.sosSection}>
          <EmergencyButton
            title="TRIGGER SOS / REPORT EMERGENCY"
            subtitle="Quick access to incident report & dispatch broadcast"
            variant="sos"
            icon="🚨"
            size="large"
            onPress={handleNavigateToEmergency}
          />
        </View>

        {/* Current Emergency Status Card */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Current Emergency Status</Text>
          <StatusCard
            title="Community Status"
            value={effectiveStatus}
            statusType={
              effectiveStatus === 'SAFE'
                ? 'safe'
                : effectiveStatus === 'STANDBY'
                ? 'warning'
                : 'danger'
            }
            icon="🛡️"
            badge={activeSosReport ? 'LIVE SOS SYNCED' : 'TAP TO CYCLE STATUS'}
            description={effectiveReadinessLabel}
            onPress={handleStatusToggle}
          />
        </View>

        {/* Primary Emergency Contacts (ICE) — Full CRUD */}
        <View style={styles.section}>
          <IceContactsManager title="Primary Emergency Contacts (ICE)" />
        </View>

        {/* Current Location (Member 2 GPS Integration) */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Current Location Preview</Text>
          <LocationCard />
        </View>

        {/* Quick Access Hotlines Directory (Redux + Saga + Supabase Full CRUD) */}
        <View style={styles.section}>
          {/* Row 1: Title + Source Badge (never overflows) */}
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionTitle}>Quick Emergency Hotlines</Text>
            <Text style={styles.sourceBadge}>
              {dataSource === 'supabase' ? '☁️ Supabase' : '📦 Default'}
            </Text>
          </View>

          {/* Row 2: Dedicated Action Bar so "+ Add Hotline" is always 100% visible */}
          <View style={styles.hotlineActionBar}>
            <TouchableOpacity
              style={styles.refreshBtn}
              onPress={() => dispatch(fetchHotlinesRequest())}
              disabled={loading}
              activeOpacity={0.75}
            >
              <Text style={styles.refreshBtnText}>
                {loading ? '⏳ Syncing...' : '↻ Sync Hotlines'}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.addToggleBtn,
                showAddForm && !editingHotlineId && styles.addToggleBtnClose,
              ]}
              onPress={handleOpenAddHotline}
              activeOpacity={0.75}
            >
              <Text style={styles.addToggleBtnText}>
                {showAddForm && !editingHotlineId ? '✕ Close Form' : '+ Add Hotline'}
              </Text>
            </TouchableOpacity>
          </View>

          {/* Error Banner */}
          {error ? (
            <TouchableOpacity
              style={styles.errorBanner}
              onPress={() => dispatch(clearHotlinesError())}
            >
              <Text style={styles.errorText}>⚠️ {error} (Tap to dismiss)</Text>
            </TouchableOpacity>
          ) : null}

          {/* Collapsible Add / Edit Hotline Form */}
          {showAddForm ? (
            <View style={styles.addFormCard}>
              <Text style={styles.addFormTitle}>
                {editingHotlineId
                  ? '✏️ Edit Emergency Hotline'
                  : '➕ Add Emergency Hotline to Supabase'}
              </Text>
              <TextInput
                style={styles.formInput}
                placeholder="Hotline Name (e.g., Red Cross Cebu)"
                placeholderTextColor="#94A3B8"
                value={newName}
                onChangeText={setNewName}
              />
              <TextInput
                style={styles.formInput}
                placeholder="Phone Number (e.g., 143 or 0917-000-0000)"
                placeholderTextColor="#94A3B8"
                keyboardType="phone-pad"
                value={newPhone}
                onChangeText={setNewPhone}
              />
              <TextInput
                style={styles.formInput}
                placeholder="Role / Description (Optional)"
                placeholderTextColor="#94A3B8"
                value={newRole}
                onChangeText={setNewRole}
              />
              <View style={styles.categoryPickerRow}>
                {['MEDICAL', 'FIRE', 'POLICE'].map((cat) => (
                  <TouchableOpacity
                    key={cat}
                    style={[
                      styles.categoryChip,
                      newCategory === cat && styles.categoryChipActive,
                    ]}
                    onPress={() => setNewCategory(cat)}
                  >
                    <Text
                      style={[
                        styles.categoryChipText,
                        newCategory === cat && styles.categoryChipTextActive,
                      ]}
                    >
                      {cat}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
              <View style={styles.formSubmitRow}>
                <TouchableOpacity
                  style={styles.cancelFormBtn}
                  onPress={resetHotlineForm}
                >
                  <Text style={styles.cancelFormBtnText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.submitHotlineBtn, adding && styles.submitDisabled]}
                  onPress={handleHotlineSubmit}
                  disabled={adding}
                >
                  {adding ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <Text style={styles.submitHotlineBtnText}>
                      {editingHotlineId ? '💾 Update Hotline' : '💾 Save Hotline'}
                    </Text>
                  )}
                </TouchableOpacity>
              </View>
            </View>
          ) : null}

          {/* Filter Row */}
          <View style={styles.filterRow}>
            {['ALL', 'MEDICAL', 'FIRE', 'POLICE'].map((cat) => (
              <TouchableOpacity
                key={cat}
                onPress={() => setActiveCategory(cat)}
                style={[
                  styles.filterTab,
                  activeCategory === cat && styles.activeFilterTab,
                ]}
              >
                <Text
                  style={[
                    styles.filterTabText,
                    activeCategory === cat && styles.activeFilterTabText,
                  ]}
                >
                  {cat}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Keyword Search Bar for Hotlines */}
          <View style={styles.searchRow}>
            <TextInput
              style={styles.searchInput}
              placeholder="🔍 Search hotlines by name, role, or number..."
              placeholderTextColor="#94A3B8"
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
            {searchQuery ? (
              <TouchableOpacity
                style={styles.searchClearBtn}
                onPress={() => setSearchQuery('')}
              >
                <Text style={styles.searchClearText}>✕</Text>
              </TouchableOpacity>
            ) : null}
          </View>

          {loading && hotlines.length === 0 ? (
            <View style={styles.loadingBox}>
              <ActivityIndicator size="small" color="#DC2626" />
              <Text style={styles.loadingText}>Loading hotlines from Supabase...</Text>
            </View>
          ) : filteredHotlines.length === 0 ? (
            <View style={styles.emptyBox}>
              <Text style={styles.emptyText}>No hotlines found for {activeCategory}.</Text>
            </View>
          ) : (
            filteredHotlines.map((contact) => (
              <EmergencyContact
                key={String(contact.id)}
                name={contact.name}
                relationship={contact.role}
                phone={contact.phone}
                availability={contact.availability}
                icon={contact.icon || '🚨'}
                onCall={() => handleCallAction(contact.name, contact.phone)}
                onMessage={() => handleAlertAction(contact.name, contact.phone)}
                onEdit={() => handleOpenEditHotline(contact)}
                onDelete={() => handleDeleteHotline(contact)}
              />
            ))
          )}
        </View>

        {/* Quick Nav to Emergency Card */}
        <View style={styles.quickAccessCard}>
          <View style={styles.quickAccessInfo}>
            <Text style={styles.quickAccessTitle}>Need immediate assistance?</Text>
            <Text style={styles.quickAccessDesc}>
              Open the full Emergency screen for multi-feature dispatch.
            </Text>
          </View>
          <TouchableOpacity
            style={styles.quickAccessBtn}
            onPress={handleNavigateToEmergency}
          >
            <Text style={styles.quickAccessBtnText}>Open Screen →</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#0F172A',
  },
  scrollContent: {
    backgroundColor: '#F8FAFC',
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 28,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
    gap: 8,
  },
  headerTextWrap: {
    flex: 1,
  },
  appTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: 0.3,
  },
  appSubtitle: {
    fontSize: 12,
    color: '#64748B',
    fontWeight: '600',
    marginTop: 2,
  },
  statusPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
  },
  pillSafe: {
    backgroundColor: '#DCFCE7',
  },
  pillStandby: {
    backgroundColor: '#FEF3C7',
  },
  pillDanger: {
    backgroundColor: '#FEE2E2',
  },
  statusPillText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#0F172A',
  },
  sosSection: {
    marginBottom: 16,
  },
  supabaseBadge: {
    marginBottom: 12,
  },
  section: {
    marginBottom: 16,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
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
  hotlineActionBar: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 10,
  },
  refreshBtn: {
    backgroundColor: '#E2E8F0',
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  refreshBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#334155',
  },
  addToggleBtn: {
    flex: 1,
    backgroundColor: '#DC2626',
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addToggleBtnClose: {
    backgroundColor: '#475569',
  },
  addToggleBtnText: {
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
  addFormCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 12,
    marginBottom: 10,
    borderWidth: 1.5,
    borderColor: '#94A3B8',
  },
  addFormTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 8,
  },
  formInput: {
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
  categoryPickerRow: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 10,
  },
  categoryChip: {
    flex: 1,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
  },
  categoryChipActive: {
    backgroundColor: '#DC2626',
  },
  categoryChipText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#475569',
  },
  categoryChipTextActive: {
    color: '#FFFFFF',
  },
  formSubmitRow: {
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
  submitHotlineBtn: {
    flex: 1,
    backgroundColor: '#16A34A',
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitDisabled: {
    opacity: 0.6,
  },
  submitHotlineBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },
  filterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 8,
    gap: 6,
  },
  filterTab: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 20,
    backgroundColor: '#E2E8F0',
  },
  activeFilterTab: {
    backgroundColor: '#DC2626',
  },
  filterTabText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#475569',
  },
  activeFilterTabText: {
    color: '#FFFFFF',
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 8,
  },
  searchInput: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 12,
    color: '#0F172A',
  },
  searchClearBtn: {
    backgroundColor: '#E2E8F0',
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 8,
  },
  searchClearText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#475569',
  },
  loadingBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 16,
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
  },
  quickAccessCard: {
    backgroundColor: '#0F172A',
    borderRadius: 12,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  quickAccessInfo: {
    flex: 1,
    marginRight: 10,
  },
  quickAccessTitle: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  quickAccessDesc: {
    color: '#94A3B8',
    fontSize: 11,
    marginTop: 2,
  },
  quickAccessBtn: {
    backgroundColor: '#DC2626',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
  },
  quickAccessBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
});
