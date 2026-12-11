/**
 * ============================================================================
 * COMMUNICATION SERVICE (services/communication.js)
 * ============================================================================
 *
 * Owner: @bargoearlgabriel22-design
 * Purpose: Opens the real Android/iOS phone dialer (`tel:`), SMS composer
 *          (`sms:`) pre-filled with SOS message & GPS link, and Google Maps
 *          using React Native `Linking`, with graceful fallback alerts.
 */

import { Alert, Linking, Platform } from 'react-native';

function sanitizePhone(phone) {
  return String(phone || '').replace(/[^\d+*#]/g, '');
}

/**
 * Opens the native phone dialer for the given emergency phone number.
 */
export async function callPhoneNumber(name, phone) {
  const cleanNumber = sanitizePhone(phone);
  if (!cleanNumber) {
    Alert.alert('Invalid Number', `No valid phone number found for ${name || 'contact'}.`);
    return;
  }

  const url = `tel:${cleanNumber}`;
  try {
    const supported = await Linking.canOpenURL(url);
    if (supported || Platform.OS === 'android') {
      await Linking.openURL(url);
    } else {
      Alert.alert(
        'Emergency Call',
        `Dial ${phone} (${name}) from a mobile device to connect.`
      );
    }
  } catch {
    Alert.alert('Emergency Call', `Unable to open dialer. Please dial ${phone} directly.`);
  }
}

/**
 * Opens the native SMS app pre-filled with an emergency alert message and
 * optional live GPS Google Maps link.
 */
export async function sendEmergencySms(name, phone, options = {}) {
  const cleanNumber = sanitizePhone(phone);
  if (!cleanNumber) {
    Alert.alert('Invalid Number', `No valid phone number found for ${name || 'contact'}.`);
    return;
  }

  const { category = 'EMERGENCY', severity = 'CRITICAL', notes = '', latitude = null, longitude = null, address = null } = options;

  const lines = [
    `🚨 SOS ${category} ALERT (${severity})`,
    `Sent via Community Emergency Response Assistant.`,
  ];

  if (notes) {
    lines.push(`Notes: ${notes}`);
  }
  if (address) {
    lines.push(`Location: ${address}`);
  }
  if (latitude != null && longitude != null) {
    lines.push(
      `GPS Map: https://www.google.com/maps/search/?api=1&query=${Number(latitude).toFixed(6)},${Number(longitude).toFixed(6)}`
    );
  }

  const body = encodeURIComponent(lines.join('\n'));
  const separator = Platform.OS === 'ios' ? '&' : '?';
  const url = `sms:${cleanNumber}${separator}body=${body}`;

  try {
    const supported = await Linking.canOpenURL(url);
    if (supported || Platform.OS === 'android') {
      await Linking.openURL(url);
    } else {
      Alert.alert(
        'Quick Emergency SMS',
        `Prepared alert for ${name} (${phone}):\n\n${lines.join('\n')}`
      );
    }
  } catch {
    Alert.alert(
      'Quick Emergency SMS',
      `Unable to open SMS app on this device.\nMessage for ${phone}:\n\n${lines.join('\n')}`
    );
  }
}

/**
 * Opens the given latitude & longitude in Google Maps.
 */
export async function openInGoogleMaps(latitude, longitude) {
  if (latitude == null || longitude == null) return;
  const lat = Number(latitude).toFixed(6);
  const lng = Number(longitude).toFixed(6);
  const url = `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;

  try {
    await Linking.openURL(url);
  } catch {
    Alert.alert('Location Coordinates', `Latitude: ${lat}\nLongitude: ${lng}`);
  }
}

export default {
  callPhoneNumber,
  sendEmergencySms,
  openInGoogleMaps,
};
