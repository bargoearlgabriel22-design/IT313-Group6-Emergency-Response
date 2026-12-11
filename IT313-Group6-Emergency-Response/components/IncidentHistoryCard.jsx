/**
 * ============================================================================
 * INCIDENT HISTORY CARD COMPONENT (components/IncidentHistoryCard.jsx)
 * ============================================================================
 *
 * Owner: @caballeroxyradnash03-coder (History, Connectivity & APK Packaging)
 * Purpose: Reusable card that reads Supabase-synced emergency reports from the
 *          Redux `emergency` slice, supports status filtering (ALL / ACTIVE /
 *          RESOLVED), and exposes optional Refresh, Resolve, and Delete hooks.
 *
 * Props:
 * @param {function} [onRefresh]  - Optional callback invoked on mount and refresh tap
 * @param {function} [onResolve]  - Optional callback invoked as onResolve(id)
 * @param {function} [onDelete]   - Optional callback invoked as onDelete(id)
 * @param {string}   [title]      - Optional header title override
 * @param {object}   [style]      - Optional container style overrides
 */

import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Modal,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSelector } from 'react-redux';
import { openInGoogleMaps } from '../services/communication';

const FILTER_OPTIONS = ['ALL', 'ACTIVE', 'RESOLVED'];
const EMPTY_REPORTS = [];

const CATEGORY_META = {
  MEDICAL: { label: 'Medical', icon: '🚑', accent: '#DC2626' },
  FIRE: { label: 'Fire', icon: '🚒', accent: '#EA580C' },
  POLICE: { label: 'Police', icon: '👮', accent: '#2563EB' },
  DISASTER: { label: 'Disaster', icon: '🌊', accent: '#0891B2' },
  ACCIDENT: { label: 'Accident', icon: '⚠️', accent: '#D97706' },
};

function getCategoryMeta(rawCategory) {
  const key = String(rawCategory || 'EMERGENCY').toUpperCase();
  return (
    CATEGORY_META[key] || {
      label: rawCategory || 'Emergency',
      icon: '🚨',
      accent: '#DC2626',
    }
  );
}

function getSeverityTheme(rawSeverity) {
  const key = String(rawSeverity || 'MODERATE').toUpperCase();
  switch (key) {
    case 'CRITICAL':
      return { bg: '#FEE2E2', text: '#991B1B', border: '#FCA5A5', label: 'CRITICAL' };
    case 'HIGH':
      return { bg: '#FFEDD5', text: '#9A3412', border: '#FDBA74', label: 'HIGH' };
    case 'LOW':
      return { bg: '#E0F2FE', text: '#075985', border: '#7DD3FC', label: 'LOW' };
    case 'MODERATE':
    default:
      return { bg: '#FEF3C7', text: '#92400E', border: '#FDE68A', label: key || 'MODERATE' };
  }
}

function normalizeStatus(rawStatus) {
  const normalized = String(rawStatus || 'ACTIVE').trim().toUpperCase();
  return normalized === 'RESOLVED' ? 'RESOLVED' : 'ACTIVE';
}

function formatTimestamp(report) {
  const raw =
    report?.created_at ||
    report?.createdAt ||
    report?.timestamp ||
    report?.updated_at;

  if (!raw) return 'Timestamp unavailable';

  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) {
    return String(raw);
  }

  return parsed.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function IncidentHistoryCard({
  onRefresh,
  onUpdate,
  onResolve,
  onDelete,
  title = 'Incident History',
  style,
}) {
  const emergencyState = useSelector((state) => state?.emergency);
  const reports = Array.isArray(emergencyState?.reports)
    ? emergencyState.reports
    : EMPTY_REPORTS;
  const loading = Boolean(emergencyState?.loading);
  const error = emergencyState?.error || null;

  const [statusFilter, setStatusFilter] = useState('ALL'); // 'ALL' | 'ACTIVE' | 'RESOLVED'
  const [searchQuery, setSearchQuery] = useState('');
  const [previewPhotoUri, setPreviewPhotoUri] = useState(null);
  const [brokenImages, setBrokenImages] = useState({});
  const [editingReportId, setEditingReportId] = useState(null);
  const [editNotes, setEditNotes] = useState('');
  const [editSeverity, setEditSeverity] = useState('HIGH');

  // Trigger optional refresh callback on mount
  useEffect(() => {
    if (typeof onRefresh === 'function') {
      onRefresh();
    }
  }, [onRefresh]);

  const counts = useMemo(() => {
    let active = 0;
    let resolved = 0;
    reports.forEach((item) => {
      if (normalizeStatus(item?.status) === 'RESOLVED') {
        resolved += 1;
      } else {
        active += 1;
      }
    });
    return {
      ALL: reports.length,
      ACTIVE: active,
      RESOLVED: resolved,
    };
  }, [reports]);

  const filteredReports = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return reports.filter((item) => {
      const matchesStatus =
        statusFilter === 'ALL' || normalizeStatus(item?.status) === statusFilter;
      if (!matchesStatus) return false;
      if (!q) return true;
      const haystack = `${item?.category || ''} ${item?.severity || ''} ${item?.notes || ''} ${item?.status || ''}`.toLowerCase();
      return haystack.includes(q);
    });
  }, [reports, statusFilter, searchQuery]);

  const handleRefreshPress = () => {
    if (typeof onRefresh === 'function') {
      onRefresh();
    }
  };

  const handleResolvePress = (id) => {
    if (typeof onResolve === 'function' && id !== undefined && id !== null) {
      onResolve(id);
    }
  };

  const handleStartEdit = (report) => {
    setEditingReportId(report.id);
    setEditNotes(report.notes || '');
    setEditSeverity(String(report.severity || 'HIGH').toUpperCase());
  };

  const handleCancelEdit = () => {
    setEditingReportId(null);
    setEditNotes('');
    setEditSeverity('HIGH');
  };

  const handleSaveEdit = () => {
    if (typeof onUpdate === 'function' && editingReportId !== null) {
      onUpdate(editingReportId, {
        notes: editNotes.trim() || null,
        severity: editSeverity,
      });
    }
    handleCancelEdit();
  };

  const handleDeletePress = (id) => {
    if (typeof onDelete !== 'function' || id === undefined || id === null) {
      return;
    }

    if (Platform.OS === 'web') {
      const confirmed =
        typeof window !== 'undefined' && typeof window.confirm === 'function'
          ? window.confirm('Delete this emergency incident record from Supabase?')
          : true;
      if (confirmed) {
        onDelete(id);
      }
      return;
    }

    Alert.alert(
      'Delete Incident Report',
      'Are you sure you want to permanently remove this incident record?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => onDelete(id),
        },
      ]
    );
  };

  const errorText =
    typeof error === 'string'
      ? error
      : error?.message || (error ? 'Failed to load incident reports.' : null);

  return (
    <View style={[styles.card, style]}>
      {/* Card Header */}
      <View style={styles.headerRow}>
        <View style={styles.headerLeft}>
          <Text style={styles.headerIcon}>📋</Text>
          <View style={styles.headerTextGroup}>
            <Text style={styles.headerTitle}>{title}</Text>
            <Text style={styles.headerSubtitle}>
              Supabase-synced emergency reports ({counts.ALL})
            </Text>
          </View>
        </View>

        <TouchableOpacity
          style={[
            styles.refreshBtn,
            (!onRefresh || loading) && styles.refreshBtnDisabled,
          ]}
          onPress={handleRefreshPress}
          disabled={!onRefresh || loading}
          activeOpacity={0.75}
        >
          {loading ? (
            <ActivityIndicator size="small" color="#1E40AF" />
          ) : (
            <Text style={styles.refreshBtnText}>↻ Refresh</Text>
          )}
        </TouchableOpacity>
      </View>

      {/* Status Filter Pills */}
      <View style={styles.filterRow}>
        {FILTER_OPTIONS.map((filterKey) => {
          const isSelected = statusFilter === filterKey;
          return (
            <TouchableOpacity
              key={filterKey}
              style={[styles.filterPill, isSelected && styles.filterPillActive]}
              onPress={() => setStatusFilter(filterKey)}
              activeOpacity={0.75}
            >
              <Text
                style={[
                  styles.filterPillText,
                  isSelected && styles.filterPillTextActive,
                ]}
              >
                {filterKey} ({counts[filterKey]})
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Keyword Search Bar */}
      <View style={styles.searchRow}>
        <TextInput
          style={styles.searchInput}
          placeholder="🔍 Search reports by category, notes, or severity..."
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

      {/* Error Banner */}
      {errorText ? (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>⚠️ {errorText}</Text>
          {typeof onRefresh === 'function' ? (
            <TouchableOpacity onPress={handleRefreshPress} style={styles.retryLink}>
              <Text style={styles.retryLinkText}>Retry</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      ) : null}

      {/* Initial Loading State */}
      {loading && reports.length === 0 ? (
        <View style={styles.loadingBox}>
          <ActivityIndicator size="large" color="#DC2626" />
          <Text style={styles.loadingText}>Syncing incident history from Supabase…</Text>
        </View>
      ) : null}

      {/* Empty State */}
      {!loading && filteredReports.length === 0 ? (
        <View style={styles.emptyBox}>
          <Text style={styles.emptyIcon}>🗂️</Text>
          <Text style={styles.emptyTitle}>
            {statusFilter === 'ALL'
              ? 'No Incident Reports Yet'
              : `No ${statusFilter} Reports`}
          </Text>
          <Text style={styles.emptySubtitle}>
            {statusFilter === 'ALL'
              ? 'Submitted SOS broadcasts and incident logs synced with Supabase will appear here.'
              : `There are currently no ${statusFilter.toLowerCase()} emergency reports matching this filter.`}
          </Text>
        </View>
      ) : null}

      {/* Report List */}
      {filteredReports.length > 0 ? (
        <View style={styles.listContainer}>
          {filteredReports.map((report, index) => {
            const reportId = report?.id ?? `report-${index}`;
            const category = getCategoryMeta(report?.category);
            const severity = getSeverityTheme(report?.severity);
            const status = normalizeStatus(report?.status);
            const isResolved = status === 'RESOLVED';
            const notes =
              report?.notes ||
              report?.description ||
              'No additional incident notes recorded.';
            const timestamp = formatTimestamp(report);

            return (
              <View
                key={String(reportId)}
                style={[
                  styles.reportItem,
                  { borderLeftColor: isResolved ? '#16A34A' : category.accent },
                ]}
              >
                {/* Top Row: Category + Status Badge */}
                <View style={styles.reportTopRow}>
                  <View style={styles.categoryGroup}>
                    <Text style={styles.categoryIcon}>{category.icon}</Text>
                    <Text style={styles.categoryTitle}>{category.label}</Text>
                  </View>

                  <View
                    style={[
                      styles.statusBadge,
                      isResolved ? styles.statusResolved : styles.statusActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.statusBadgeText,
                        isResolved
                          ? styles.statusResolvedText
                          : styles.statusActiveText,
                      ]}
                    >
                      {isResolved ? '✓ RESOLVED' : '● ACTIVE'}
                    </Text>
                  </View>
                </View>

                {/* Meta Row: Severity + Timestamp */}
                <View style={styles.metaRow}>
                  <View
                    style={[
                      styles.severityBadge,
                      {
                        backgroundColor: severity.bg,
                        borderColor: severity.border,
                      },
                    ]}
                  >
                    <Text style={[styles.severityText, { color: severity.text }]}>
                      {severity.label}
                    </Text>
                  </View>
                  <Text style={styles.timestampText}>🕒 {timestamp}</Text>
                </View>

                {/* Incident Notes or Inline Edit Form */}
                {editingReportId === report?.id ? (
                  <View style={styles.inlineEditBox}>
                    <Text style={styles.inlineEditLabel}>Edit Severity:</Text>
                    <View style={styles.editSeverityRow}>
                      {['MODERATE', 'HIGH', 'CRITICAL'].map((lvl) => (
                        <TouchableOpacity
                          key={lvl}
                          style={[
                            styles.editSeverityChip,
                            editSeverity === lvl && styles.editSeverityChipActive,
                          ]}
                          onPress={() => setEditSeverity(lvl)}
                        >
                          <Text
                            style={[
                              styles.editSeverityText,
                              editSeverity === lvl && styles.editSeverityTextActive,
                            ]}
                          >
                            {lvl}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                    <Text style={styles.inlineEditLabel}>Edit Incident Notes:</Text>
                    <TextInput
                      style={styles.inlineEditInput}
                      value={editNotes}
                      onChangeText={setEditNotes}
                      multiline
                      placeholder="Update incident details..."
                      placeholderTextColor="#94A3B8"
                    />
                    <View style={styles.inlineEditActions}>
                      <TouchableOpacity
                        style={styles.inlineCancelBtn}
                        onPress={handleCancelEdit}
                      >
                        <Text style={styles.inlineCancelText}>Cancel</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={styles.inlineSaveBtn}
                        onPress={handleSaveEdit}
                      >
                        <Text style={styles.inlineSaveText}>💾 Save Changes</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                ) : (
                  <Text style={styles.notesText}>{notes}</Text>
                )}

                {/* Optional Coordinates Display — Clickable Google Maps Link */}
                {report?.latitude != null && report?.longitude != null ? (
                  <TouchableOpacity
                    style={styles.coordsLink}
                    onPress={() => openInGoogleMaps(report.latitude, report.longitude)}
                    activeOpacity={0.75}
                  >
                    <Text style={styles.coordsText}>
                      📍 {Number(report.latitude).toFixed(5)}, {Number(report.longitude).toFixed(5)} • Open in Google Maps 🗺️
                    </Text>
                  </TouchableOpacity>
                ) : null}

                {/* Attached Photo Evidence Preview (Supabase photo_uri) */}
                {report?.photo_uri ? (
                  <View style={styles.evidenceContainer}>
                    <View style={styles.evidenceHeader}>
                      <Text style={styles.evidenceLabel}>📷 Photo Evidence</Text>
                      {!brokenImages[String(reportId)] ? (
                        <Text style={styles.evidenceHint}>Tap to enlarge</Text>
                      ) : null}
                    </View>
                    {brokenImages[String(reportId)] ? (
                      <View style={styles.evidenceFallback}>
                        <Text style={styles.evidenceFallbackText}>
                          ⚠️ Photo stored on another device (local file path)
                        </Text>
                      </View>
                    ) : (
                      <TouchableOpacity
                        activeOpacity={0.85}
                        onPress={() => setPreviewPhotoUri(report.photo_uri)}
                      >
                        <Image
                          source={{ uri: report.photo_uri }}
                          style={styles.evidenceImage}
                          resizeMode="cover"
                          onError={() =>
                            setBrokenImages((prev) => ({
                              ...prev,
                              [String(reportId)]: true,
                            }))
                          }
                        />
                      </TouchableOpacity>
                    )}
                  </View>
                ) : null}

                {/* Action Buttons */}
                <View style={styles.actionRow}>
                  {typeof onUpdate === 'function' ? (
                    <TouchableOpacity
                      style={[styles.actionBtn, styles.editBtn]}
                      onPress={() => handleStartEdit(report)}
                      activeOpacity={0.75}
                    >
                      <Text style={styles.editBtnText}>✏️ Edit</Text>
                    </TouchableOpacity>
                  ) : null}

                  {!isResolved ? (
                    <TouchableOpacity
                      style={[
                        styles.actionBtn,
                        styles.resolveBtn,
                        !onResolve && styles.actionBtnMuted,
                      ]}
                      onPress={() => handleResolvePress(report?.id)}
                      disabled={!onResolve}
                      activeOpacity={0.75}
                    >
                      <Text style={styles.resolveBtnText}>✓ Resolve</Text>
                    </TouchableOpacity>
                  ) : null}

                  <TouchableOpacity
                    style={[
                      styles.actionBtn,
                      styles.deleteBtn,
                      !onDelete && styles.actionBtnMuted,
                    ]}
                    onPress={() => handleDeletePress(report?.id)}
                    disabled={!onDelete}
                    activeOpacity={0.75}
                  >
                    <Text style={styles.deleteBtnText}>🗑️ Delete</Text>
                  </TouchableOpacity>
                </View>
              </View>
            );
          })}
        </View>
      ) : null}

      {/* Fullscreen Photo Preview Modal */}
      <Modal
        visible={Boolean(previewPhotoUri)}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setPreviewPhotoUri(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>📷 Incident Photo Evidence</Text>
              <TouchableOpacity
                style={styles.modalCloseBtn}
                onPress={() => setPreviewPhotoUri(null)}
                activeOpacity={0.75}
              >
                <Text style={styles.modalCloseText}>✕ Close</Text>
              </TouchableOpacity>
            </View>
            {previewPhotoUri ? (
              <Image
                source={{ uri: previewPhotoUri }}
                style={styles.modalImage}
                resizeMode="contain"
              />
            ) : null}
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    marginVertical: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 8,
  },
  headerIcon: {
    fontSize: 22,
    marginRight: 10,
  },
  headerTextGroup: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0F172A',
  },
  headerSubtitle: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 1,
  },
  refreshBtn: {
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    minWidth: 74,
    alignItems: 'center',
  },
  refreshBtnDisabled: {
    opacity: 0.55,
  },
  refreshBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#1E40AF',
  },
  filterRow: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 12,
  },
  filterPill: {
    flex: 1,
    paddingVertical: 7,
    paddingHorizontal: 8,
    borderRadius: 20,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  filterPillActive: {
    backgroundColor: '#DC2626',
    borderColor: '#B91C1C',
  },
  filterPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#475569',
  },
  filterPillTextActive: {
    color: '#FFFFFF',
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 12,
  },
  errorText: {
    flex: 1,
    fontSize: 12,
    color: '#991B1B',
    fontWeight: '600',
    marginRight: 8,
  },
  retryLink: {
    backgroundColor: '#DC2626',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
  },
  retryLinkText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  loadingBox: {
    paddingVertical: 28,
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  loadingText: {
    marginTop: 10,
    fontSize: 12,
    fontWeight: '600',
    color: '#475569',
  },
  emptyBox: {
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: '#CBD5E1',
    borderRadius: 12,
    backgroundColor: '#F8FAFC',
    paddingVertical: 24,
    paddingHorizontal: 18,
    alignItems: 'center',
  },
  emptyIcon: {
    fontSize: 30,
    marginBottom: 6,
  },
  emptyTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1E293B',
    marginBottom: 4,
  },
  emptySubtitle: {
    fontSize: 12,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 17,
  },
  listContainer: {
    gap: 10,
  },
  reportItem: {
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderLeftWidth: 4,
  },
  reportTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  categoryGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 8,
  },
  categoryIcon: {
    fontSize: 16,
    marginRight: 6,
  },
  categoryTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0F172A',
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  statusActive: {
    backgroundColor: '#FEE2E2',
  },
  statusResolved: {
    backgroundColor: '#DCFCE7',
  },
  statusBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  statusActiveText: {
    color: '#991B1B',
  },
  statusResolvedText: {
    color: '#166534',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
    flexWrap: 'wrap',
    gap: 6,
  },
  severityBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
  },
  severityText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  timestampText: {
    fontSize: 11,
    color: '#64748B',
    fontWeight: '500',
  },
  notesText: {
    fontSize: 12,
    color: '#334155',
    lineHeight: 17,
    marginBottom: 8,
  },
  coordsText: {
    fontSize: 11,
    color: '#475569',
    fontWeight: '600',
    marginBottom: 8,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 2,
  },
  actionBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 8,
    alignItems: 'center',
    borderWidth: 1,
  },
  actionBtnMuted: {
    opacity: 0.5,
  },
  resolveBtn: {
    backgroundColor: '#DCFCE7',
    borderColor: '#86EFAC',
  },
  resolveBtnText: {
    color: '#166534',
    fontSize: 12,
    fontWeight: '700',
  },
  deleteBtn: {
    backgroundColor: '#FEF2F2',
    borderColor: '#FECACA',
  },
  deleteBtnText: {
    color: '#DC2626',
    fontSize: 12,
    fontWeight: '700',
  },
  evidenceContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    padding: 8,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  evidenceHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  evidenceLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#0F172A',
  },
  evidenceHint: {
    fontSize: 10,
    fontWeight: '600',
    color: '#2563EB',
  },
  evidenceImage: {
    width: '100%',
    height: 170,
    borderRadius: 8,
    backgroundColor: '#E2E8F0',
  },
  evidenceFallback: {
    backgroundColor: '#FEF2F2',
    borderRadius: 8,
    padding: 10,
    alignItems: 'center',
  },
  evidenceFallbackText: {
    fontSize: 11,
    color: '#991B1B',
    fontWeight: '600',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.88)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  modalCard: {
    width: '100%',
    maxWidth: 480,
    backgroundColor: '#0F172A',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: '#334155',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  modalTitle: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
  modalCloseBtn: {
    backgroundColor: '#DC2626',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  modalCloseText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  modalImage: {
    width: '100%',
    height: 380,
    borderRadius: 10,
    backgroundColor: '#1E293B',
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 6,
  },
  searchInput: {
    flex: 1,
    backgroundColor: '#F8FAFC',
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
  coordsLink: {
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    marginBottom: 8,
  },
  editBtn: {
    backgroundColor: '#EFF6FF',
    borderColor: '#BFDBFE',
  },
  editBtnText: {
    color: '#1D4ED8',
    fontSize: 12,
    fontWeight: '700',
  },
  inlineEditBox: {
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    padding: 10,
    borderWidth: 1,
    borderColor: '#93C5FD',
    marginBottom: 8,
  },
  inlineEditLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#475569',
    marginBottom: 4,
  },
  editSeverityRow: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 8,
  },
  editSeverityChip: {
    flex: 1,
    paddingVertical: 6,
    borderRadius: 6,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
  },
  editSeverityChipActive: {
    backgroundColor: '#DC2626',
  },
  editSeverityText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#475569',
  },
  editSeverityTextActive: {
    color: '#FFFFFF',
  },
  inlineEditInput: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    padding: 8,
    fontSize: 12,
    color: '#0F172A',
    minHeight: 54,
    textAlignVertical: 'top',
    marginBottom: 8,
  },
  inlineEditActions: {
    flexDirection: 'row',
    gap: 8,
  },
  inlineCancelBtn: {
    backgroundColor: '#E2E8F0',
    paddingVertical: 7,
    paddingHorizontal: 14,
    borderRadius: 8,
  },
  inlineCancelText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#334155',
  },
  inlineSaveBtn: {
    flex: 1,
    backgroundColor: '#16A34A',
    paddingVertical: 7,
    borderRadius: 8,
    alignItems: 'center',
  },
  inlineSaveText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#FFFFFF',
  },
});
