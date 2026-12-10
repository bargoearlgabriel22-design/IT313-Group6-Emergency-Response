import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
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

// Redux Actions (@bargoearlgabriel22-design & @jeroldsantua00)
import {
  addHotlineRequest,
  clearHotlinesError,
  fetchHotlinesRequest,
  setCommunityStatus,
} from '../redux/slices/hotlinesSlice';
import { fetchProfileRequest } from '../redux/slices/profileSlice';

/**
 * ============================================================================
 * HOME / DASHBOARD SCREEN (app/dashboard.jsx)
 * ============================================================================
 *
 * Owner: @bargoearlgabriel22-design (Branch: feature/final-bargo-dashboard)
 * Purpose: Central command and status monitoring dashboard for community members.
 *
 * Final PIT Architecture Integration:
 *  - Redux (useSelector / useDispatch): Reads global hotlines, community status,
 *    loading/error states, and synced primary ICE contact from Redux store.
 *  - Redux-Saga + Service Layer: Dispatches `fetchHotlinesRequest` and
 *    `addHotlineRequest`, handled asynchronously by `hotlinesSaga` and
 *    `services/hotlineService.js` against Supabase.
 *  - useEffect: Triggers initial Supabase hotlines fetch on screen mount.
 *  - useState: Manages local UI states (category filter & Add Hotline form).
 */
export default function DashboardScreen() {
  const router = useRouter();
  const dispatch = useDispatch();

  // ----------------------------------------------------
  // Global Redux State (hotlines + optional synced profile)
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

  const savedProfile = useSelector((state) => state.profile?.profile);

  // ----------------------------------------------------
  // Local Component State (useState)
  // ----------------------------------------------------
  const [activeCategory, setActiveCategory] = useState('ALL');
  const [showAddForm, setShowAddForm] = useState(false);
  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newRole, setNewRole] = useState('');
  const [newCategory, setNewCategory] = useState('POLICE');

  // ----------------------------------------------------
  // Side Effect (useEffect) — Fetch Hotlines & Profile from Supabase on Mount
  // ----------------------------------------------------
  useEffect(() => {
    dispatch(fetchHotlinesRequest());
    dispatch(fetchProfileRequest());
  }, [dispatch]);

  // Primary Emergency Contact (Uses Supabase-synced Profile if loaded, else Midterm default)
  const primaryContact = {
    name: savedProfile?.contact_name || 'Juan Dela Cruz (Primary ICE)',
    phone: savedProfile?.contact_phone || '0917-123-4567',
    relationship: savedProfile?.relationship || 'Parent / Guardian',
    availability: 'Primary Emergency Contact',
    icon: '👤',
  };

  // Filter hotlines by local `activeCategory` state
  const filteredHotlines = hotlines.filter((item) => {
    if (activeCategory === 'ALL') return true;
    return item.category === activeCategory;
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

  const handleAddHotlineSubmit = () => {
    if (!newName.trim() || !newPhone.trim()) {
      Alert.alert('Missing Fields', 'Please enter both a hotline name and phone number.');
      return;
    }

    dispatch(
      addHotlineRequest({
        name: newName,
        phone: newPhone,
        role: newRole || 'Community Response Unit',
        category: newCategory,
      })
    );

    setNewName('');
    setNewPhone('');
    setNewRole('');
    setShowAddForm(false);
  };

  const handleCallAction = (name, phone) => {
    Alert.alert(
      'Emergency Call',
      `Connecting to ${name} (${phone})...\n(Native phone dialer integration).`
    );
  };

  const handleAlertAction = (name) => {
    Alert.alert(
      'Quick Alert Sent',
      `Emergency notification broadcasted to ${name}.`
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" backgroundColor="#0F172A" />
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* App Title & Community Greeting */}
        <View style={styles.header}>
          <View>
            <Text style={styles.appTitle}>Community Response</Text>
            <Text style={styles.appSubtitle}>Emergency Assistance Assistant</Text>
          </View>
          <View
            style={[
              styles.statusPill,
              currentStatus === 'SAFE' && styles.pillSafe,
              currentStatus === 'STANDBY' && styles.pillStandby,
              currentStatus === 'EMERGENCY' && styles.pillDanger,
            ]}
          >
            <Text style={styles.statusPillText}>
              {currentStatus === 'SAFE' && '🟢 SAFE'}
              {currentStatus === 'STANDBY' && '🟡 STANDBY'}
              {currentStatus === 'EMERGENCY' && '🔴 EMERGENCY'}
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
            value={currentStatus}
            statusType={
              currentStatus === 'SAFE'
                ? 'safe'
                : currentStatus === 'STANDBY'
                ? 'warning'
                : 'danger'
            }
            icon="🛡️"
            badge="TAP TO CYCLE STATUS"
            description={readinessLabel}
            onPress={handleStatusToggle}
          />
        </View>

        {/* Primary Emergency Contact Preview */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Primary Emergency Contact</Text>
          <EmergencyContact
            name={primaryContact.name}
            relationship={primaryContact.relationship}
            phone={primaryContact.phone}
            availability={primaryContact.availability}
            icon={primaryContact.icon}
            onCall={() => handleCallAction(primaryContact.name, primaryContact.phone)}
            onMessage={() => handleAlertAction(primaryContact.name)}
          />
        </View>

        {/* Current Location (Member 2 GPS Integration) */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Current Location Preview</Text>
          <LocationCard />
        </View>

        {/* Quick Access Hotlines Directory (Redux + Saga + Supabase) */}
        <View style={styles.section}>
          <View style={styles.sectionHeaderRow}>
            <View style={styles.sectionTitleGroup}>
              <Text style={styles.sectionTitle}>Quick Emergency Hotlines</Text>
              <Text style={styles.sourceBadge}>
                {dataSource === 'supabase' ? '☁️ Supabase' : '📦 Default'}
              </Text>
            </View>
            <View style={styles.headerActions}>
              <TouchableOpacity
                style={styles.refreshBtn}
                onPress={() => dispatch(fetchHotlinesRequest())}
                disabled={loading}
              >
                <Text style={styles.refreshBtnText}>↻ Sync</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.addToggleBtn}
                onPress={() => setShowAddForm((prev) => !prev)}
              >
                <Text style={styles.addToggleBtnText}>
                  {showAddForm ? '✕ Close' : '+ Add'}
                </Text>
              </TouchableOpacity>
            </View>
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

          {/* Collapsible Add Hotline Form (Local useState -> Redux-Saga -> Supabase) */}
          {showAddForm ? (
            <View style={styles.addFormCard}>
              <Text style={styles.addFormTitle}>Add Emergency Hotline to Supabase</Text>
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
              <TouchableOpacity
                style={[styles.submitHotlineBtn, adding && styles.submitDisabled]}
                onPress={handleAddHotlineSubmit}
                disabled={adding}
              >
                {adding ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text style={styles.submitHotlineBtnText}>💾 Save Hotline to Supabase</Text>
                )}
              </TouchableOpacity>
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
                onMessage={() => handleAlertAction(contact.name)}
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
    marginBottom: 14,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  sectionTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#475569',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 6,
  },
  sourceBadge: {
    fontSize: 10,
    fontWeight: '700',
    color: '#0369A1',
    backgroundColor: '#E0F2FE',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
    marginBottom: 6,
  },
  headerActions: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 6,
  },
  refreshBtn: {
    backgroundColor: '#E2E8F0',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  refreshBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#334155',
  },
  addToggleBtn: {
    backgroundColor: '#0F172A',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  addToggleBtnText: {
    fontSize: 11,
    fontWeight: '700',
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
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  addFormTitle: {
    fontSize: 12,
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
  submitHotlineBtn: {
    backgroundColor: '#16A34A',
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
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
