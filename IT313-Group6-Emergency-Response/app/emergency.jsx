import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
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
import { useDispatch, useSelector } from 'react-redux';

// ============================================================================
// REDUX ACTIONS (FINAL PIT - SUPABASE + REDUX-SAGA)
// ============================================================================
import {
  clearEmergencyError,
  createEmergencyReportRequest,
  deleteEmergencyReportRequest,
  fetchEmergencyReportsRequest,
  resolveEmergencyReportRequest,
  updateEmergencyReportRequest,
} from '../redux/slices/emergencySlice';
import { fetchIceContactsRequest } from '../redux/slices/iceContactsSlice';
import { callPhoneNumber, sendEmergencySms } from '../services/communication';

// ============================================================================
// REUSABLE COMPONENTS (MEMBER 1)
// ============================================================================
import EmergencyButton from '../components/EmergencyButton';
import StatusCard from '../components/StatusCard';
import EmergencyContact from '../components/EmergencyContact';

// ============================================================================
// MEMBER INTEGRATION IMPORTS
// ============================================================================
import LocationCard from '../components/LocationCard';    // MEMBER 2 - LOCATION
import EvidenceCard from '../components/EvidenceCard';    // MEMBER 3 - CAMERA / PHOTO EVIDENCE
import SensorDisplay from '../components/SensorDisplay';     // MEMBER 4 - SENSOR
import IncidentHistoryCard from '../components/IncidentHistoryCard'; // MEMBER 4 - CLOUD HISTORY
import {
  clearEmergencyInformation,
  getEmergencyInformation,
  saveEmergencyInformation,
  saveEvidenceImage,
} from '../services/storage';                                // MEMBER 4 - STORAGE
import {
  capturePhoto,
  pickImageFromLibrary,
} from '../services/camera';                                 // MEMBER 3 - CAMERA

/**
 * ============================================================================
 * EMERGENCY SCREEN (app/emergency.jsx)
 * ============================================================================
 * 
 * Layer: Presentation Layer & Central Integration Container (Member 1)
 * Purpose: Central emergency dispatch screen coordinating all member modules.
 * 
 * 6 Clearly Separated Sections:
 * 1. Emergency Status
 * 2. Emergency Contact
 * 3. Current Location (Member 2 Integration Area)
 * 4. Photo Evidence (Member 3 Integration Area)
 * 5. Sensor Information (Member 4 Integration Area)
 * 6. Saved Emergency Information (Member 4 Storage Integration Area)
 * 
 * - Member 1 owns the presentation layout, UI state, and integration containers.
 * - Hardware APIs and specific services (GPS, Camera, Sensors, AsyncStorage)
 *   are decoupled into standalone components and services owned by Members 2–4.
 */
export default function EmergencyScreen() {
  // ----------------------------------------------------
  // Redux State & Dispatch (Supabase + Redux-Saga)
  // ----------------------------------------------------
  const dispatch = useDispatch();
  const { activeReport, reports, loading, submitting, error } = useSelector(
    (state) => state.emergency
  );
  const iceContacts = useSelector((state) => state.iceContacts?.items || []);

  // ----------------------------------------------------
  // Local State Management (Member 1 UI Presentation)
  // ----------------------------------------------------
  const [selectedCategory, setSelectedCategory] = useState('MEDICAL');
  const [severityLevel, setSeverityLevel] = useState('CRITICAL'); // 'MODERATE' | 'HIGH' | 'CRITICAL'
  const [incidentNotes, setIncidentNotes] = useState('');
  const [currentLocation, setCurrentLocation] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const pendingCreateRef = useRef(false);

  const isAlertActive = Boolean(activeReport);
  const activeAlertTimestamp = activeReport?.created_at
    ? new Date(activeReport.created_at).toLocaleTimeString()
    : null;

  // Fetch existing emergency reports & ICE contacts from Supabase on mount
  useEffect(() => {
    dispatch(fetchEmergencyReportsRequest());
    dispatch(fetchIceContactsRequest());
  }, [dispatch]);

  // Emergency Incident Categories
  const incidentCategories = [
    { id: 'MEDICAL', label: 'Medical', icon: '🚑', color: '#DC2626' },
    { id: 'FIRE', label: 'Fire', icon: '🚒', color: '#EA580C' },
    { id: 'POLICE', label: 'Police', icon: '👮', color: '#2563EB' },
    { id: 'DISASTER', label: 'Disaster', icon: '🌊', color: '#0891B2' },
    { id: 'ACCIDENT', label: 'Accident', icon: '⚠️', color: '#D97706' },
  ];

  // ----------------------------------------------------
  // UI Event Handlers (Presentation Triggers)
  // ----------------------------------------------------
  const handleBroadcastSOS = () => {
    pendingCreateRef.current = true;
    dispatch(
      createEmergencyReportRequest({
        category: selectedCategory,
        severity: severityLevel,
        notes: incidentNotes || null,
        photo_uri: photoUri || null,
        latitude: currentLocation?.latitude ?? null,
        longitude: currentLocation?.longitude ?? null,
      })
    );

    Alert.alert(
      '🚨 Sending Emergency Report',
      `Category: ${selectedCategory}\nSeverity: ${severityLevel}\nGPS Location: ${currentLocation?.latitude != null ? `${currentLocation.latitude.toFixed(4)}, ${currentLocation.longitude.toFixed(4)} ✓` : 'Unavailable'}\nPhoto Evidence: ${photoUri ? 'Attached ✓' : 'None'}\n\nSaving report to Supabase Incident History...`
    );
  };

  // Auto-clear form notes & photo after a successful Supabase SOS broadcast
  useEffect(() => {
    if (pendingCreateRef.current && !submitting) {
      pendingCreateRef.current = false;
      if (!error) {
        setIncidentNotes('');
        setPhotoUri(null);
      }
    }
  }, [submitting, error]);

  const handlePullRefresh = () => {
    setRefreshing(true);
    dispatch(fetchEmergencyReportsRequest());
    dispatch(fetchIceContactsRequest());
    setTimeout(() => setRefreshing(false), 600);
  };

  const handleQuickCapturePhoto = async () => {
    const result = await capturePhoto();
    if (result?.success && result?.uri) {
      const saved = await saveEvidenceImage(result.uri, `${selectedCategory} Emergency`);
      setPhotoUri(saved?.evidence?.permanentUri || result.uri);
    } else if (result?.error && !result?.canceled) {
      Alert.alert('Camera', result.error);
    }
  };

  const handleQuickPickPhoto = async () => {
    const result = await pickImageFromLibrary();
    if (result?.success && result?.uri) {
      const saved = await saveEvidenceImage(result.uri, `${selectedCategory} Emergency`);
      setPhotoUri(saved?.evidence?.permanentUri || result.uri);
    } else if (result?.error && !result?.canceled) {
      Alert.alert('Gallery', result.error);
    }
  };

  const handleDeactivateSOS = () => {
    if (!activeReport?.id) return;

    Alert.alert(
      'Cancel Emergency Alert',
      'Are you sure you want to deactivate the active SOS broadcast?',
      [
        { text: 'Keep Active', style: 'cancel' },
        {
          text: 'Deactivate',
          style: 'destructive',
          onPress: () => {
            dispatch(resolveEmergencyReportRequest(activeReport.id));
          },
        },
      ]
    );
  };

  const handleCallDispatcher = (contactName, phone) => {
    callPhoneNumber(contactName, phone);
  };

  const handleAlertContact = (contactName, phone) => {
    sendEmergencySms(contactName, phone, {
      category: selectedCategory,
      severity: severityLevel,
      notes: incidentNotes || 'Emergency assistance needed right away!',
      latitude: currentLocation?.latitude ?? null,
      longitude: currentLocation?.longitude ?? null,
      address: currentLocation?.address ?? null,
    });
  };

  // Memoized callbacks for IncidentHistoryCard (prevents unnecessary re-fetch loops)
  const handleRefreshHistory = useCallback(() => {
    dispatch(fetchEmergencyReportsRequest());
  }, [dispatch]);

  const handleUpdateHistory = useCallback(
    (id, updates) => {
      dispatch(updateEmergencyReportRequest({ id, updates }));
    },
    [dispatch]
  );

  const handleResolveHistory = useCallback(
    (id) => {
      dispatch(resolveEmergencyReportRequest(id));
    },
    [dispatch]
  );

  const handleDeleteHistory = useCallback(
    (id) => {
      dispatch(deleteEmergencyReportRequest(id));
    },
    [dispatch]
  );

  const handleImpactDetected = useCallback(
    (reading) => {
      const mag = reading?.magnitude ? Number(reading.magnitude).toFixed(2) : '2.8+';
      Alert.alert(
        '⚠️ High Impact / Fall Detected!',
        `Accelerometer detected sudden high impact (${mag}G).\n\nWould you like to broadcast an Emergency SOS report to Supabase now?`,
        [
          { text: 'I Am Safe', style: 'cancel' },
          {
            text: 'Broadcast SOS Now',
            style: 'destructive',
            onPress: () => {
              pendingCreateRef.current = true;
              dispatch(
                createEmergencyReportRequest({
                  category: 'ACCIDENT',
                  severity: 'CRITICAL',
                  notes: `Auto-triggered from accelerometer high impact (${mag}G).`,
                  photo_uri: photoUri || null,
                  latitude: currentLocation?.latitude ?? null,
                  longitude: currentLocation?.longitude ?? null,
                })
              );
            },
          },
        ]
      );
    },
    [dispatch, photoUri, currentLocation]
  );

  // ----------------------------------------------------
  // Member 3 - Camera & Photo Evidence State
  // ----------------------------------------------------
  const [photoUri, setPhotoUri] = useState(null);

  // ----------------------------------------------------
  // Member 4 - Local Emergency Information Storage Handlers
  // ----------------------------------------------------
  const [savedEmergencyData, setSavedEmergencyData] = useState(null);
  const [storageStatusMessage, setStorageStatusMessage] = useState('No saved records yet.');

  // Load existing saved emergency information on mount
  useEffect(() => {
    (async () => {
      try {
        const res = await getEmergencyInformation();
        if (res.success && res.data) {
          setSavedEmergencyData(res.data);
          setStorageStatusMessage(`Loaded: ${res.data.category || 'Incident'} (${res.data.timestamp || 'Recorded'})`);
        }
      } catch (err) {
        console.warn('Storage initial load error:', err);
      }
    })();
  }, []);

  const handleSaveToStorage = async () => {
    const payload = {
      category: selectedCategory,
      severity: severityLevel,
      notes: incidentNotes || 'No notes specified',
      photoAttached: !!photoUri,
      photoUri: photoUri || null,
      timestamp: new Date().toLocaleTimeString(),
      date: new Date().toLocaleDateString(),
    };

    const res = await saveEmergencyInformation(payload);
    if (res.success) {
      setSavedEmergencyData(payload);
      setStorageStatusMessage(`Saved: ${payload.category} (${payload.timestamp})`);
      Alert.alert(
        '💾 Local Storage Saved',
        `Offline emergency information saved successfully to device storage!\n\nCategory: ${payload.category}\nSeverity: ${payload.severity}\nTime: ${payload.timestamp}\nNotes: ${payload.notes}`,
        [{ text: 'OK' }]
      );
    } else {
      Alert.alert('Storage Error', res.error || 'Failed to save emergency data.');
    }
  };

  const handleRetrieveFromStorage = async () => {
    const res = await getEmergencyInformation();
    if (res.success && res.data) {
      setSavedEmergencyData(res.data);
      Alert.alert(
        '📂 Stored Emergency Record',
        `Category: ${res.data.category}\nSeverity: ${res.data.severity}\nNotes: ${res.data.notes}\nSaved At: ${res.data.timestamp} (${res.data.date || 'Today'})`,
        [{ text: 'Done' }]
      );
    } else {
      Alert.alert('Offline Storage', 'No saved emergency records found on device.');
    }
  };

  const handleClearStorage = async () => {
    Alert.alert(
      'Clear Stored Data',
      'Are you sure you want to remove the saved emergency information from device storage?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear Data',
          style: 'destructive',
          onPress: async () => {
            const res = await clearEmergencyInformation();
            if (res.success) {
              setSavedEmergencyData(null);
              setStorageStatusMessage('No saved records yet.');
              Alert.alert('Storage Cleared', 'Local emergency information has been removed.');
            }
          },
        },
      ]
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" backgroundColor="#7F1D1D" />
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
        {/* Top Header & Emergency Identifier */}
        <View style={styles.header}>
          <View>
            <Text style={styles.headerTitle}>Emergency Central</Text>
            <Text style={styles.headerSubtitle}>
              Incident Reporting & Emergency Dispatch
            </Text>
          </View>
          <View style={styles.urgentBadge}>
            <Text style={styles.urgentBadgeText}>URGENT</Text>
          </View>
        </View>

        {/* Error Feedback Banner */}
        {error ? (
          <View style={styles.errorBanner}>
            <Text style={styles.errorBannerText}>⚠️ {error}</Text>
            <TouchableOpacity
              onPress={() => dispatch(clearEmergencyError())}
              style={styles.errorDismissBtn}
            >
              <Text style={styles.errorDismissText}>Dismiss</Text>
            </TouchableOpacity>
          </View>
        ) : null}

        {/* Active Emergency Broadcast Banner */}
        {isAlertActive ? (
          <View style={styles.activeBanner}>
            <Text style={styles.activeBannerTitle}>🚨 ACTIVE SOS BROADCAST</Text>
            <Text style={styles.activeBannerText}>
              {activeReport.category} • {activeReport.severity}
              {activeAlertTimestamp ? ` • Initiated at ${activeAlertTimestamp}` : ''}
            </Text>
            <Text style={styles.activeBannerSub}>
              Responders and emergency contacts have been notified via Supabase.
            </Text>
          </View>
        ) : null}

        {/* ============================================================ */}
        {/* SECTION 1: EMERGENCY STATUS                                  */}
        {/* ============================================================ */}
        <View style={styles.section}>
          <Text style={styles.sectionHeader}>1. Emergency Status</Text>

          <StatusCard
            title="System Alert Status"
            value={
              isAlertActive
                ? `ACTIVE SOS: ${activeReport.category}`
                : 'STANDBY (READY TO BROADCAST)'
            }
            statusType={isAlertActive ? 'danger' : 'safe'}
            icon="🚨"
            badge={isAlertActive ? 'BROADCASTING' : 'READY'}
            description={
              isAlertActive
                ? `Active emergency signal broadcasting at ${activeReport.severity} level.`
                : 'Select category and severity below to broadcast emergency response.'
            }
          />

          <View style={styles.syncStatusRow}>
            {loading ? (
              <View style={styles.syncStatusInner}>
                <ActivityIndicator size="small" color="#2563EB" />
                <Text style={styles.syncStatusText}>
                  Syncing emergency reports with Supabase...
                </Text>
              </View>
            ) : (
              <Text style={styles.syncStatusText}>
                ☁️ Supabase Synced: {reports.length} report{reports.length === 1 ? '' : 's'} logged
              </Text>
            )}
          </View>

          {/* Incident Category Selector */}
          <Text style={styles.subSectionTitle}>Select Incident Category:</Text>
          <View style={styles.categoryGrid}>
            {incidentCategories.map((cat) => {
              const isSelected = selectedCategory === cat.id;
              return (
                <TouchableOpacity
                  key={cat.id}
                  style={[
                    styles.categoryCard,
                    isSelected && {
                      borderColor: cat.color,
                      backgroundColor: '#FEF2F2',
                    },
                  ]}
                  onPress={() => setSelectedCategory(cat.id)}
                  activeOpacity={0.7}
                >
                  <Text style={styles.categoryIcon}>{cat.icon}</Text>
                  <Text
                    style={[
                      styles.categoryLabel,
                      isSelected && { color: cat.color, fontWeight: '800' },
                    ]}
                  >
                    {cat.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Severity Selector */}
          <Text style={styles.subSectionTitle}>Urgency / Severity Level:</Text>
          <View style={styles.severityRow}>
            {['MODERATE', 'HIGH', 'CRITICAL'].map((level) => {
              const isSelected = severityLevel === level;
              return (
                <TouchableOpacity
                  key={level}
                  style={[
                    styles.severityBtn,
                    isSelected && styles.severityBtnActive,
                    isSelected && level === 'CRITICAL' && styles.criticalBtnActive,
                  ]}
                  onPress={() => setSeverityLevel(level)}
                >
                  <Text
                    style={[
                      styles.severityBtnText,
                      isSelected && styles.severityBtnTextActive,
                    ]}
                  >
                    {level}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Additional Incident Details */}
          <Text style={styles.subSectionTitle}>Incident Notes (Optional):</Text>
          <TextInput
            style={styles.textInput}
            placeholder="Describe immediate danger, victims, or landmarks..."
            placeholderTextColor="#94A3B8"
            multiline
            numberOfLines={3}
            value={incidentNotes}
            onChangeText={setIncidentNotes}
          />
        </View>

        {/* Primary Broadcast / Cancel SOS Button */}
        <View style={styles.actionSection}>
          {/* Quick Photo Evidence Attachment Bar before Sending Emergency */}
          <View style={styles.quickPhotoBar}>
            <View style={styles.quickPhotoHeader}>
              <Text style={styles.quickPhotoTitle}>
                {photoUri ? '📷 Photo Evidence Ready to Send' : '📷 Add Photo Before Sending (Optional)'}
              </Text>
              {photoUri ? (
                <TouchableOpacity
                  style={styles.quickPhotoRemoveBtn}
                  onPress={() => setPhotoUri(null)}
                >
                  <Text style={styles.quickPhotoRemoveText}>✕ Remove</Text>
                </TouchableOpacity>
              ) : null}
            </View>

            {photoUri ? (
              <Image
                source={{ uri: photoUri }}
                style={styles.quickPhotoThumb}
                resizeMode="cover"
              />
            ) : null}

            <View style={styles.quickPhotoBtnRow}>
              <TouchableOpacity
                style={styles.quickPhotoActionBtn}
                onPress={handleQuickCapturePhoto}
                activeOpacity={0.75}
              >
                <Text style={styles.quickPhotoActionText}>📸 Take Photo</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.quickPhotoActionBtn}
                onPress={handleQuickPickPhoto}
                activeOpacity={0.75}
              >
                <Text style={styles.quickPhotoActionText}>🖼️ Choose Gallery</Text>
              </TouchableOpacity>
            </View>
          </View>

          {submitting ? (
            <View style={styles.submittingRow}>
              <ActivityIndicator size="small" color="#DC2626" />
              <Text style={styles.submittingText}>
                {isAlertActive
                  ? 'Updating SOS status in Supabase...'
                  : 'Sending emergency report to Supabase...'}
              </Text>
            </View>
          ) : null}

          {/* Always-Available Send Emergency Button */}
          <EmergencyButton
            title={
              submitting
                ? 'SENDING EMERGENCY...'
                : photoUri
                ? `SEND ${selectedCategory} EMERGENCY (WITH PHOTO)`
                : `SEND ${selectedCategory} EMERGENCY / SOS`
            }
            subtitle={
              photoUri
                ? 'Includes attached photo evidence & logs to Supabase History'
                : 'Signal responders & log emergency report to Supabase'
            }
            variant="sos"
            icon="🚨"
            size="large"
            disabled={submitting}
            onPress={handleBroadcastSOS}
          />

          {/* Cancel Active SOS Button (shown when an SOS is active) */}
          {isAlertActive ? (
            <View style={styles.cancelSosSpacer}>
              <EmergencyButton
                title={submitting ? 'CANCELLING SOS...' : 'CANCEL ACTIVE SOS SIGNAL'}
                subtitle="Mark active emergency as RESOLVED in Supabase"
                variant="secondary"
                icon="🛑"
                size="medium"
                disabled={submitting}
                onPress={handleDeactivateSOS}
              />
            </View>
          ) : null}
        </View>

        {/* ============================================================ */}
        {/* SECTION 2: EMERGENCY CONTACT (Synced from ICE Contacts CRUD) */}
        {/* ============================================================ */}
        <View style={styles.section}>
          <Text style={styles.sectionHeader}>2. Emergency Contact</Text>
          {iceContacts.length > 0 ? (
            iceContacts.map((contact) => (
              <EmergencyContact
                key={String(contact.id)}
                name={contact.is_primary ? `⭐ ${contact.name}` : contact.name}
                relationship={contact.relationship || 'Family / Guardian'}
                phone={contact.phone}
                availability={contact.availability || 'In Case of Emergency (ICE)'}
                icon="👤"
                onCall={() => handleCallDispatcher(contact.name, contact.phone)}
                onMessage={() => handleAlertContact(contact.name, contact.phone)}
              />
            ))
          ) : (
            <EmergencyContact
              name="Maria Dela Cruz (ICE Contact)"
              relationship="Parent / Next of Kin"
              phone="0917-123-4567"
              availability="Primary In Case of Emergency"
              icon="👤"
              onCall={() => handleCallDispatcher('Maria Dela Cruz', '0917-123-4567')}
              onMessage={() => handleAlertContact('Maria Dela Cruz', '0917-123-4567')}
            />
          )}
          <EmergencyContact
            name="National Emergency Dispatch Desk"
            relationship="Police, Medical & Rescue"
            phone="911"
            availability="24/7 Priority Emergency"
            icon="🚨"
            onCall={() => handleCallDispatcher('911 Dispatch Desk', '911')}
          />
        </View>

        {/* ============================================================ */}
        {/* SECTION 3: CURRENT LOCATION                                  */}
        {/* // MEMBER 2 - LOCATION FEATURE                               */}
        {/* ============================================================ */}
        <View style={styles.section}>
          <Text style={styles.sectionHeader}>3. Current Location</Text>
          <LocationCard onLocationUpdate={(loc) => setCurrentLocation(loc)} />
        </View>

        {/* ============================================================ */}
        {/* SECTION 4: PHOTO EVIDENCE                                    */}
        {/* // MEMBER 3 - CAMERA / PHOTO EVIDENCE FEATURE                */}
        {/* ============================================================ */}
        <View style={styles.section}>
          <Text style={styles.sectionHeader}>4. Photo Evidence</Text>
          <EvidenceCard
            imageUri={photoUri}
            onCapture={(uri) => setPhotoUri(uri)}
            onSelectImage={(uri) => setPhotoUri(uri)}
            onDelete={() => {
              setPhotoUri(null);
              setSavedEmergencyData((prev) => (prev ? { ...prev, photoUri: null } : null));
            }}
            onRemove={() => {
              setPhotoUri(null);
              setSavedEmergencyData((prev) => (prev ? { ...prev, photoUri: null } : null));
            }}
            title="Photo Evidence"
            subtitle="Capture incident scene for emergency responders"
            allowLibrary={true}
          />

          {/* Quick Send Emergency Button right below Photo Evidence */}
          <View style={styles.sendBelowPhotoWrap}>
            <EmergencyButton
              title={
                submitting
                  ? 'SENDING TO SUPABASE...'
                  : photoUri
                  ? `📤 SEND ${selectedCategory} EMERGENCY WITH PHOTO`
                  : `📤 SEND ${selectedCategory} EMERGENCY REPORT`
              }
              subtitle={
                photoUri
                  ? 'Photo attached ✓ — Tap to send directly to Supabase History'
                  : 'Tap to send emergency report to Supabase Incident History'
              }
              variant="sos"
              icon="🚨"
              size="medium"
              disabled={submitting}
              onPress={handleBroadcastSOS}
            />
          </View>
        </View>

        {/* ============================================================ */}
        {/* SECTION 5: SENSOR INFORMATION                                */}
        {/* // MEMBER 4 - SENSOR FEATURE                                 */}
        {/* ============================================================ */}
        <View style={styles.section}>
          <Text style={styles.sectionHeader}>5. Sensor Information</Text>
          <SensorDisplay onImpactDetected={handleImpactDetected} />
        </View>

        {/* ============================================================ */}
        {/* SECTION 6: SAVED EMERGENCY INFORMATION                       */}
        {/* // MEMBER 4 - STORAGE FEATURE                                */}
        {/* ============================================================ */}
        <View style={styles.section}>
          <Text style={styles.sectionHeader}>6. Saved Emergency Information</Text>
          <View style={styles.storageCard}>
            <View style={styles.storageHeaderRow}>
              <View style={styles.storageTitleRow}>
                <Text style={styles.storageIcon}>💾</Text>
                <Text style={styles.storageTitle}>Offline Incident Storage</Text>
              </View>
              <View
                style={[
                  styles.storageBadge,
                  savedEmergencyData ? styles.storageBadgeActive : styles.storageBadgeEmpty,
                ]}
              >
                <Text
                  style={[
                    styles.storageBadgeText,
                    savedEmergencyData ? styles.storageBadgeTextActive : styles.storageBadgeTextEmpty,
                  ]}
                >
                  {savedEmergencyData ? 'DATA STORED' : 'NO DATA'}
                </Text>
              </View>
            </View>

            <View style={styles.storageDataBox}>
              <Text style={styles.storageDataLabel}>Storage Status:</Text>
              <Text style={styles.storageDataText}>{storageStatusMessage}</Text>
              {savedEmergencyData ? (
                <View style={styles.storageRecordDetails}>
                  <Text style={styles.storageDetailText}>
                    • Category: {savedEmergencyData.category}
                  </Text>
                  <Text style={styles.storageDetailText}>
                    • Severity: {savedEmergencyData.severity}
                  </Text>
                  <Text style={styles.storageDetailText} numberOfLines={2}>
                    • Notes: {savedEmergencyData.notes}
                  </Text>
                </View>
              ) : null}

              {savedEmergencyData?.photoUri ? (
                <View style={styles.storagePhotoBox}>
                  <Text style={styles.storagePhotoLabel}>📷 Photo Evidence Attached:</Text>
                  <Image
                    source={{ uri: savedEmergencyData.photoUri }}
                    style={styles.storagePhotoPreview}
                    resizeMode="cover"
                  />
                  <Text style={styles.storagePhotoNote}>
                    ✅ Evidence photo linked to this saved incident report
                  </Text>
                </View>
              ) : null}
            </View>

            {/* Clickable Actions */}
            <View style={styles.storageBtnRow}>
              <TouchableOpacity
                style={[styles.storageActionBtn, styles.storageSaveBtn]}
                onPress={handleSaveToStorage}
                activeOpacity={0.7}
              >
                <Text style={styles.storageBtnIcon}>💾</Text>
                <Text style={styles.storageSaveBtnText}>Save Info</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.storageActionBtn, styles.storageLoadBtn]}
                onPress={handleRetrieveFromStorage}
                activeOpacity={0.7}
              >
                <Text style={styles.storageBtnIcon}>📂</Text>
                <Text style={styles.storageLoadBtnText}>Retrieve</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.storageActionBtn, styles.storageClearBtn]}
                onPress={handleClearStorage}
                activeOpacity={0.7}
              >
                <Text style={styles.storageBtnIcon}>🗑️</Text>
                <Text style={styles.storageClearBtnText}>Clear</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* ============================================================ */}
        {/* SECTION 7: CLOUD INCIDENT HISTORY (SUPABASE + REDUX)         */}
        {/* // MEMBER 4 - INCIDENT HISTORY CARD INTEGRATION              */}
        {/* ============================================================ */}
        <View style={styles.section}>
          <Text style={styles.sectionHeader}>7. Cloud Incident History</Text>
          <IncidentHistoryCard
            title="Supabase Incident History"
            onRefresh={handleRefreshHistory}
            onUpdate={handleUpdateHistory}
            onResolve={handleResolveHistory}
            onDelete={handleDeleteHistory}
          />
        </View>

        {/* Safety Instructions Card */}
        <View style={styles.protocolCard}>
          <Text style={styles.protocolTitle}>📋 Emergency Protocol Summary:</Text>
          <Text style={styles.protocolItem}>• Step 1: Ensure immediate physical safety.</Text>
          <Text style={styles.protocolItem}>• Step 2: Broadcast SOS signal with category.</Text>
          <Text style={styles.protocolItem}>• Step 3: Keep phone powered on for responder dispatch.</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#7F1D1D', // Deep Red Theme
  },
  scrollContent: {
    backgroundColor: '#F8FAFC',
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 36,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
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
  urgentBadge: {
    backgroundColor: '#FEE2E2',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#FCA5A5',
  },
  urgentBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#DC2626',
    letterSpacing: 0.5,
  },
  activeBanner: {
    backgroundColor: '#DC2626',
    borderRadius: 12,
    padding: 14,
    marginBottom: 16,
    borderWidth: 2,
    borderColor: '#FCA5A5',
    alignItems: 'center',
  },
  activeBannerTitle: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  activeBannerText: {
    color: '#FEE2E2',
    fontSize: 12,
    fontWeight: '600',
    marginTop: 4,
  },
  activeBannerSub: {
    color: '#FFFFFF',
    fontSize: 11,
    marginTop: 4,
    fontStyle: 'italic',
  },
  errorBanner: {
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FCA5A5',
    borderRadius: 10,
    padding: 12,
    marginBottom: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  errorBannerText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    color: '#991B1B',
  },
  errorDismissBtn: {
    backgroundColor: '#FEE2E2',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
  },
  errorDismissText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#DC2626',
  },
  syncStatusRow: {
    backgroundColor: '#EFF6FF',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    marginTop: 6,
    borderWidth: 1,
    borderColor: '#DBEAFE',
  },
  syncStatusInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  syncStatusText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#1E40AF',
  },
  submittingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 8,
  },
  submittingText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#DC2626',
  },
  quickPhotoBar: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  quickPhotoHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  quickPhotoTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#1E293B',
  },
  quickPhotoRemoveBtn: {
    backgroundColor: '#FEE2E2',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  quickPhotoRemoveText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#DC2626',
  },
  quickPhotoThumb: {
    width: '100%',
    height: 150,
    borderRadius: 8,
    marginBottom: 8,
    backgroundColor: '#E2E8F0',
  },
  quickPhotoBtnRow: {
    flexDirection: 'row',
    gap: 8,
  },
  quickPhotoActionBtn: {
    flex: 1,
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
    paddingVertical: 9,
    borderRadius: 8,
    alignItems: 'center',
  },
  quickPhotoActionText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#1D4ED8',
  },
  cancelSosSpacer: {
    marginTop: 10,
  },
  sendBelowPhotoWrap: {
    marginTop: 10,
  },
  section: {
    marginBottom: 16,
  },
  sectionHeader: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1E293B',
    marginBottom: 8,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  subSectionTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#64748B',
    marginTop: 10,
    marginBottom: 6,
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  categoryCard: {
    flexBasis: '30%',
    flexGrow: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    paddingVertical: 12,
    paddingHorizontal: 8,
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
  },
  categoryIcon: {
    fontSize: 24,
    marginBottom: 4,
  },
  categoryLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#475569',
  },
  severityRow: {
    flexDirection: 'row',
    gap: 8,
  },
  severityBtn: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    paddingVertical: 10,
    alignItems: 'center',
  },
  severityBtnActive: {
    backgroundColor: '#F59E0B',
    borderColor: '#D97706',
  },
  criticalBtnActive: {
    backgroundColor: '#DC2626',
    borderColor: '#991B1B',
  },
  severityBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#475569',
  },
  severityBtnTextActive: {
    color: '#FFFFFF',
  },
  textInput: {
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    padding: 12,
    fontSize: 13,
    color: '#0F172A',
    minHeight: 70,
    textAlignVertical: 'top',
  },
  actionSection: {
    marginVertical: 10,
  },
  protocolCard: {
    backgroundColor: '#EFF6FF',
    borderRadius: 10,
    borderLeftWidth: 4,
    borderLeftColor: '#3B82F6',
    padding: 12,
    marginTop: 6,
  },
  protocolTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1E40AF',
    marginBottom: 6,
  },
  protocolItem: {
    fontSize: 12,
    color: '#1E3A8A',
    lineHeight: 18,
  },
  // Member 4 - Storage Card Styles
  storageCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 14,
    marginVertical: 6,
    borderWidth: 1.5,
    borderColor: '#BBF7D0',
    borderLeftWidth: 5,
    borderLeftColor: '#16A34A',
    shadowColor: '#16A34A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  storageHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#DCFCE7',
    paddingBottom: 8,
  },
  storageTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  storageIcon: {
    fontSize: 18,
    marginRight: 6,
  },
  storageTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#14532D',
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
  storageBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
  },
  storageBadgeActive: {
    backgroundColor: '#DCFCE7',
  },
  storageBadgeEmpty: {
    backgroundColor: '#F1F5F9',
  },
  storageBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  storageBadgeTextActive: {
    color: '#16A34A',
  },
  storageBadgeTextEmpty: {
    color: '#64748B',
  },
  storageDataBox: {
    backgroundColor: '#F0FDF4',
    borderRadius: 8,
    padding: 10,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#DCFCE7',
  },
  storageDataLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#166534',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
    marginBottom: 2,
  },
  storageDataText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#14532D',
  },
  storageRecordDetails: {
    marginTop: 6,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: '#BBF7D0',
  },
  storageDetailText: {
    fontSize: 12,
    color: '#15803D',
    marginVertical: 1,
  },
  storageBtnRow: {
    flexDirection: 'row',
    gap: 8,
  },
  storageActionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 9,
    borderRadius: 8,
  },
  storageSaveBtn: {
    backgroundColor: '#16A34A',
  },
  storageLoadBtn: {
    backgroundColor: '#2563EB',
  },
  storageClearBtn: {
    backgroundColor: '#EF4444',
  },
  storageBtnIcon: {
    fontSize: 13,
    marginRight: 4,
  },
  storageSaveBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  storageLoadBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  storageClearBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  storagePhotoBox: {
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#DCFCE7',
  },
  storagePhotoLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#166534',
    marginBottom: 6,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  storagePhotoPreview: {
    width: '100%',
    height: 180,
    borderRadius: 8,
    backgroundColor: '#0F172A',
  },
  storagePhotoNote: {
    fontSize: 11,
    color: '#15803D',
    marginTop: 4,
    fontWeight: '500',
  },
});
