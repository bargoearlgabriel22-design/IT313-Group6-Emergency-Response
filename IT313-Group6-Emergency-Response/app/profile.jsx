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
import { useDispatch, useSelector } from 'react-redux';

// Reusable Presentation Components (Member 1)
import EmergencyButton from '../components/EmergencyButton';
import EmergencyContact from '../components/EmergencyContact';
import StatusCard from '../components/StatusCard';

// Redux Profile Actions
import {
  clearProfileError,
  fetchProfileRequest,
  saveProfileRequest,
} from '../redux/slices/profileSlice';

/**
 * ============================================================================
 * PROFILE SCREEN (app/profile.jsx)
 * ============================================================================
 *
 * Layer: Presentation & State Integration Layer (@jeroldsantua00)
 * Purpose: Displays user identity and primary In Case of Emergency (ICE) details,
 *          backed by Redux, Redux-Saga, and Supabase persistence.
 */
export default function ProfileScreen() {
  const dispatch = useDispatch();
  const { profile, loading, saving, error, lastSavedAt } = useSelector(
    (state) => state.profile
  );

  // ----------------------------------------------------
  // Local Controlled Form State
  // ----------------------------------------------------
  const [isEditing, setIsEditing] = useState(false);

  // User Profile Info
  const [name, setName] = useState('Juan Dela Cruz');
  const [studentId, setStudentId] = useState('2023-01234');
  const [course, setCourse] = useState('BS Information Technology');
  const [yearLevel, setYearLevel] = useState('3rd Year');
  const [bloodType, setBloodType] = useState('O+');
  const [homeAddress, setHomeAddress] = useState('Sector 4, Barangay Central');

  // ICE Emergency Contact Info
  const [contactName, setContactName] = useState('Maria Dela Cruz');
  const [contactPhone, setContactPhone] = useState('0917-123-4567');
  const [relationship, setRelationship] = useState('Parent / Guardian');

  // ----------------------------------------------------
  // Effect #1: Fetch profile from Supabase on mount
  // ----------------------------------------------------
  useEffect(() => {
    dispatch(fetchProfileRequest());
  }, [dispatch]);

  // ----------------------------------------------------
  // Effect #2: Populate controlled form fields when Supabase data loads
  // ----------------------------------------------------
  useEffect(() => {
    if (profile) {
      setName(profile.name ?? 'Juan Dela Cruz');
      setStudentId(profile.student_id ?? '2023-01234');
      setCourse(profile.course ?? 'BS Information Technology');
      setYearLevel(profile.year_level ?? '3rd Year');
      setBloodType(profile.blood_type ?? 'O+');
      setHomeAddress(profile.home_address ?? 'Sector 4, Barangay Central');
      setContactName(profile.contact_name ?? 'Maria Dela Cruz');
      setContactPhone(profile.contact_phone ?? '0917-123-4567');
      setRelationship(profile.relationship ?? 'Parent / Guardian');
    }
  }, [profile]);

  // ----------------------------------------------------
  // UI Event Handlers
  // ----------------------------------------------------
  const handleToggleEdit = () => {
    if (isEditing) {
      const formData = {
        name: name.trim(),
        student_id: studentId.trim(),
        course: course.trim(),
        year_level: yearLevel.trim(),
        blood_type: bloodType.trim(),
        home_address: homeAddress.trim(),
        contact_name: contactName.trim(),
        contact_phone: contactPhone.trim(),
        relationship: relationship.trim(),
      };
      dispatch(saveProfileRequest(formData));
      setIsEditing(false);
    } else {
      if (error) {
        dispatch(clearProfileError());
      }
      setIsEditing(true);
    }
  };

  const getSyncStatusProps = () => {
    if (loading) {
      return {
        statusType: 'info',
        value: 'Loading profile from Supabase...',
        badge: 'LOADING',
        description: 'Fetching saved identity and ICE contact details.',
      };
    }
    if (saving) {
      return {
        statusType: 'warning',
        value: 'Saving changes to Supabase...',
        badge: 'SAVING',
        description: 'Persisting updated profile and ICE information.',
      };
    }
    if (error) {
      return {
        statusType: 'danger',
        value: 'Supabase Sync Error',
        badge: 'ERROR',
        description: error,
      };
    }
    if (lastSavedAt) {
      return {
        statusType: 'safe',
        value: 'Synced to Supabase',
        badge: 'SYNCED',
        description: `Last saved: ${new Date(lastSavedAt).toLocaleString()}`,
      };
    }
    return {
      statusType: 'info',
      value: 'Ready to Sync',
      badge: 'LOCAL',
      description: 'Edit and save to persist your profile to Supabase.',
    };
  };

  const syncStatus = getSyncStatusProps();

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" backgroundColor="#0F172A" />
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Profile Header */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>User Profile & ICE Info</Text>
          <Text style={styles.headerSubtitle}>
            Personal identity and emergency contact registry
          </Text>
        </View>

        {/* Supabase Sync Status Banner */}
        <StatusCard
          title="Profile Cloud Sync"
          value={syncStatus.value}
          statusType={syncStatus.statusType}
          icon={error ? '⚠️' : loading || saving ? '⏳' : '☁️'}
          badge={syncStatus.badge}
          description={syncStatus.description}
        />

        {(loading || saving) && (
          <View style={styles.spinnerRow}>
            <ActivityIndicator size="small" color="#2563EB" />
            <Text style={styles.spinnerText}>
              {saving ? 'Saving profile to Supabase...' : 'Loading profile from Supabase...'}
            </Text>
          </View>
        )}

        {error ? (
          <View style={styles.errorBanner}>
            <Text style={styles.errorBannerText}>{error}</Text>
            <View style={styles.errorActions}>
              <TouchableOpacity
                onPress={() => dispatch(fetchProfileRequest())}
                style={styles.errorActionBtn}
              >
                <Text style={styles.errorActionText}>Retry</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => dispatch(clearProfileError())}
                style={styles.errorDismissBtn}
              >
                <Text style={styles.errorDismissText}>Dismiss</Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : null}

        {/* User Avatar Summary Card */}
        <View style={styles.avatarCard}>
          <View style={styles.avatarCircle}>
            <Text style={styles.avatarEmoji}>👤</Text>
          </View>
          <View style={styles.avatarInfo}>
            <Text style={styles.userName}>{name}</Text>
            <Text style={styles.userSub}>{course} • {yearLevel}</Text>
            <Text style={styles.userId}>ID: {studentId} • Blood: {bloodType}</Text>
          </View>
        </View>

        {/* ============================================================ */}
        {/* USER INFORMATION SECTION                                      */}
        {/* ============================================================ */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>User Information</Text>
          <View style={styles.card}>
            {/* Full Name */}
            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Full Name</Text>
              {isEditing ? (
                <TextInput
                  style={styles.input}
                  value={name}
                  onChangeText={setName}
                  placeholder="Enter full name"
                />
              ) : (
                <Text style={styles.fieldValue}>{name}</Text>
              )}
            </View>

            <View style={styles.divider} />

            {/* Student ID */}
            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Student / Citizen ID</Text>
              {isEditing ? (
                <TextInput
                  style={styles.input}
                  value={studentId}
                  onChangeText={setStudentId}
                  placeholder="Enter student ID"
                />
              ) : (
                <Text style={styles.fieldValue}>{studentId}</Text>
              )}
            </View>

            <View style={styles.divider} />

            {/* Course / Program */}
            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Course / Program</Text>
              {isEditing ? (
                <TextInput
                  style={styles.input}
                  value={course}
                  onChangeText={setCourse}
                  placeholder="Enter course"
                />
              ) : (
                <Text style={styles.fieldValue}>{course}</Text>
              )}
            </View>

            <View style={styles.divider} />

            {/* Year Level */}
            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Year Level</Text>
              {isEditing ? (
                <TextInput
                  style={styles.input}
                  value={yearLevel}
                  onChangeText={setYearLevel}
                  placeholder="Enter year level"
                />
              ) : (
                <Text style={styles.fieldValue}>{yearLevel}</Text>
              )}
            </View>

            <View style={styles.divider} />

            {/* Blood Type */}
            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Blood Type</Text>
              {isEditing ? (
                <TextInput
                  style={styles.input}
                  value={bloodType}
                  onChangeText={setBloodType}
                  placeholder="Enter blood type"
                />
              ) : (
                <Text style={styles.fieldValue}>{bloodType}</Text>
              )}
            </View>

            <View style={styles.divider} />

            {/* Home Address */}
            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Community Address</Text>
              {isEditing ? (
                <TextInput
                  style={styles.input}
                  value={homeAddress}
                  onChangeText={setHomeAddress}
                  placeholder="Enter address"
                />
              ) : (
                <Text style={styles.fieldValue}>{homeAddress}</Text>
              )}
            </View>
          </View>
        </View>

        {/* ============================================================ */}
        {/* EMERGENCY CONTACT INFORMATION (ICE) SECTION                   */}
        {/* ============================================================ */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Emergency Contact Information (ICE)</Text>
          <View style={styles.card}>
            {/* Contact Name */}
            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Emergency Contact Name</Text>
              {isEditing ? (
                <TextInput
                  style={styles.input}
                  value={contactName}
                  onChangeText={setContactName}
                  placeholder="Enter ICE contact name"
                />
              ) : (
                <Text style={styles.fieldValue}>{contactName}</Text>
              )}
            </View>

            <View style={styles.divider} />

            {/* Phone Number */}
            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Emergency Phone Number</Text>
              {isEditing ? (
                <TextInput
                  style={styles.input}
                  value={contactPhone}
                  onChangeText={setContactPhone}
                  placeholder="Enter emergency phone number"
                  keyboardType="phone-pad"
                />
              ) : (
                <Text style={[styles.fieldValue, styles.phoneHighlight]}>
                  {contactPhone}
                </Text>
              )}
            </View>

            <View style={styles.divider} />

            {/* Relationship */}
            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Relationship</Text>
              {isEditing ? (
                <TextInput
                  style={styles.input}
                  value={relationship}
                  onChangeText={setRelationship}
                  placeholder="Enter relationship"
                />
              ) : (
                <Text style={styles.fieldValue}>{relationship}</Text>
              )}
            </View>
          </View>
        </View>

        {/* ICE Quick Contact Preview Component */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>ICE Contact Preview</Text>
          <EmergencyContact
            name={contactName}
            relationship={relationship}
            phone={contactPhone}
            availability="Primary In Case of Emergency (ICE)"
            icon="👤"
            onCall={() =>
              Alert.alert('Call ICE', `Calling ${contactName} at ${contactPhone}...`)
            }
            onMessage={() =>
              Alert.alert('Alert ICE', `Sending emergency SMS alert to ${contactName}...`)
            }
          />
        </View>

        {/* Edit / Save Action Button */}
        <View style={styles.actionSection}>
          <EmergencyButton
            title={
              saving
                ? 'SAVING TO SUPABASE...'
                : isEditing
                  ? 'SAVE PROFILE CHANGES'
                  : 'EDIT PROFILE DETAILS'
            }
            subtitle={
              saving
                ? 'Syncing modifications to Supabase...'
                : isEditing
                  ? 'Save modifications to Supabase via Redux-Saga'
                  : 'Tap to edit personal and emergency contact information'
            }
            variant={isEditing ? 'success' : 'secondary'}
            icon={saving ? '⏳' : isEditing ? '💾' : '✏️'}
            size="medium"
            disabled={loading || saving}
            onPress={handleToggleEdit}
          />
        </View>

        {/* Supabase Persistence Note Card */}
        <View style={styles.noteCard}>
          <Text style={styles.noteTitle}>☁️ Supabase Profile Persistence</Text>
          <Text style={styles.noteBody}>
            Profile and ICE contact details are managed with Redux & Redux-Saga and
            persisted to the Supabase profiles table (id: default-user).
          </Text>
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
    paddingBottom: 32,
  },
  header: {
    marginBottom: 14,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: 0.3,
  },
  headerSubtitle: {
    fontSize: 12,
    color: '#64748B',
    fontWeight: '500',
    marginTop: 2,
  },
  spinnerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EFF6FF',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  spinnerText: {
    marginLeft: 8,
    fontSize: 12,
    fontWeight: '600',
    color: '#1E40AF',
  },
  errorBanner: {
    backgroundColor: '#FEF2F2',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#FECACA',
    padding: 12,
    marginBottom: 12,
  },
  errorBannerText: {
    fontSize: 12,
    color: '#991B1B',
    fontWeight: '600',
    marginBottom: 8,
  },
  errorActions: {
    flexDirection: 'row',
    gap: 8,
  },
  errorActionBtn: {
    backgroundColor: '#DC2626',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  errorActionText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  errorDismissBtn: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#FCA5A5',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  errorDismissText: {
    color: '#991B1B',
    fontSize: 11,
    fontWeight: '700',
  },
  avatarCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 14,
    marginBottom: 14,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  avatarCircle: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: '#F1F5F9',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  avatarEmoji: {
    fontSize: 26,
  },
  avatarInfo: {
    flex: 1,
  },
  userName: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
  },
  userSub: {
    fontSize: 12,
    color: '#64748B',
    fontWeight: '600',
    marginTop: 1,
  },
  userId: {
    fontSize: 11,
    color: '#DC2626',
    fontWeight: '700',
    marginTop: 2,
  },
  section: {
    marginBottom: 14,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#475569',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 6,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 2,
    elevation: 1,
  },
  fieldGroup: {
    paddingVertical: 8,
  },
  fieldLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#94A3B8',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  fieldValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#0F172A',
  },
  phoneHighlight: {
    color: '#DC2626',
    fontWeight: '700',
  },
  input: {
    backgroundColor: '#F8FAFC',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    paddingHorizontal: 10,
    paddingVertical: 6,
    fontSize: 13,
    color: '#0F172A',
  },
  divider: {
    height: 1,
    backgroundColor: '#F1F5F9',
  },
  actionSection: {
    marginVertical: 10,
  },
  noteCard: {
    backgroundColor: '#EFF6FF',
    borderRadius: 10,
    borderLeftWidth: 4,
    borderLeftColor: '#3B82F6',
    padding: 12,
    marginTop: 4,
  },
  noteTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#1E40AF',
    marginBottom: 4,
  },
  noteBody: {
    fontSize: 11,
    color: '#1E3A8A',
    lineHeight: 16,
  },
});
