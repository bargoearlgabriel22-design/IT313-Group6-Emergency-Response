/**
 * ============================================================================
 * SUPABASE STATUS BADGE COMPONENT (components/SupabaseStatusBadge.jsx)
 * ============================================================================
 *
 * Owner: @caballeroxyradnash03-coder (History, Connectivity & APK Packaging)
 * Purpose: Reusable live connectivity pill that pings Supabase on mount and
 *          allows users to tap the badge to re-verify connection & latency.
 *
 * Props:
 * @param {object}   [style]          - Optional extra container style overrides
 * @param {function} [onStatusChange] - Optional callback receiving health result
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { checkSupabaseConnection } from '../services/healthService';

export default function SupabaseStatusBadge({ style, onStatusChange }) {
  const [status, setStatus] = useState('checking'); // 'checking' | 'connected' | 'offline'
  const [latencyMs, setLatencyMs] = useState(null);
  const [checking, setChecking] = useState(true);
  const [errorMessage, setErrorMessage] = useState(null);

  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const runHealthCheck = useCallback(async () => {
    if (!isMountedRef.current) return;

    setChecking(true);
    setErrorMessage(null);

    const result = await checkSupabaseConnection();

    if (!isMountedRef.current) return;

    if (result.connected) {
      setStatus('connected');
      setLatencyMs(result.latencyMs);
      setErrorMessage(null);
    } else {
      setStatus('offline');
      setLatencyMs(result.latencyMs ?? null);
      setErrorMessage(result.error || 'Unable to reach Supabase');
    }

    setChecking(false);

    if (typeof onStatusChange === 'function') {
      onStatusChange(result);
    }
  }, [onStatusChange]);

  // Run connectivity check automatically on mount
  useEffect(() => {
    runHealthCheck();
  }, [runHealthCheck]);

  const isConnected = status === 'connected';
  const isOffline = status === 'offline';

  const pillStyle = checking
    ? styles.pillChecking
    : isConnected
    ? styles.pillConnected
    : styles.pillOffline;

  const dotStyle = isConnected ? styles.dotConnected : styles.dotOffline;

  const labelStyle = checking
    ? styles.textChecking
    : isConnected
    ? styles.textConnected
    : styles.textOffline;

  const statusText = checking
    ? 'Checking Supabase…'
    : isConnected
    ? `Supabase Connected • ${latencyMs ?? 0}ms`
    : 'Offline / Error';

  return (
    <TouchableOpacity
      activeOpacity={0.75}
      onPress={runHealthCheck}
      disabled={checking}
      accessibilityRole="button"
      accessibilityLabel={
        isOffline && errorMessage
          ? `${statusText}: ${errorMessage}. Tap to retry.`
          : `${statusText}. Tap to re-check Supabase connection.`
      }
      style={[styles.pill, pillStyle, style]}
    >
      {checking ? (
        <ActivityIndicator
          size="small"
          color="#475569"
          style={styles.spinner}
        />
      ) : (
        <View style={[styles.dot, dotStyle]} />
      )}

      <Text style={[styles.text, labelStyle]} numberOfLines={1}>
        {statusText}
      </Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
  pillChecking: {
    backgroundColor: '#F1F5F9',
    borderColor: '#CBD5E1',
  },
  pillConnected: {
    backgroundColor: '#DCFCE7',
    borderColor: '#86EFAC',
  },
  pillOffline: {
    backgroundColor: '#FEE2E2',
    borderColor: '#FCA5A5',
  },
  spinner: {
    marginRight: 6,
    transform: [{ scale: 0.75 }],
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 7,
  },
  dotConnected: {
    backgroundColor: '#16A34A',
  },
  dotOffline: {
    backgroundColor: '#DC2626',
  },
  text: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  textChecking: {
    color: '#475569',
  },
  textConnected: {
    color: '#166534',
  },
  textOffline: {
    color: '#991B1B',
  },
});
