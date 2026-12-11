import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

/**
 * EmergencyContact Component
 *
 * Layer: Presentation Layer (Member 1)
 * Purpose: Reusable card for displaying emergency contact information,
 *          In Case of Emergency (ICE) family members, and institutional hotlines.
 *          Supports optional Call, Alert, Edit, and Delete actions cleanly on
 *          narrow mobile screens without clipping.
 */
export default function EmergencyContact({
  name = 'Primary Emergency Contact',
  phone = '09XXXXXXXXX',
  relationship,
  category,
  availability = '24/7 Available',
  icon = '👤',
  onCall,
  onMessage,
  onEdit,
  onDelete,
}) {
  const displayRole = relationship || category || 'Emergency Contact';
  const hasCrudActions = Boolean(onEdit || onDelete);

  return (
    <View style={styles.cardContainer}>
      <View style={styles.topRow}>
        <View style={styles.leftSection}>
          <View style={styles.iconCircle}>
            <Text style={styles.iconText}>{icon}</Text>
          </View>
          <View style={styles.infoContainer}>
            <Text style={styles.nameText} numberOfLines={2}>
              {name}
            </Text>
            <Text style={styles.roleText} numberOfLines={1}>
              {displayRole}
            </Text>
            <Text style={styles.phoneText}>{phone}</Text>
            {availability ? (
              <Text style={styles.availabilityText} numberOfLines={1}>
                • {availability}
              </Text>
            ) : null}
          </View>
        </View>

        {!hasCrudActions && (onCall || onMessage) ? (
          <View style={styles.inlineActions}>
            {onCall ? (
              <TouchableOpacity
                activeOpacity={0.7}
                style={[styles.actionButton, styles.callButton]}
                onPress={onCall}
              >
                <Text style={styles.callButtonText}>📞 Call</Text>
              </TouchableOpacity>
            ) : null}

            {onMessage ? (
              <TouchableOpacity
                activeOpacity={0.7}
                style={[styles.actionButton, styles.messageButton]}
                onPress={onMessage}
              >
                <Text style={styles.messageButtonText}>💬 Alert</Text>
              </TouchableOpacity>
            ) : null}
          </View>
        ) : null}
      </View>

      {hasCrudActions ? (
        <View style={styles.crudActionRow}>
          {onCall ? (
            <TouchableOpacity
              activeOpacity={0.7}
              style={[styles.crudBtn, styles.callButton]}
              onPress={onCall}
            >
              <Text style={styles.callButtonText}>📞 Call</Text>
            </TouchableOpacity>
          ) : null}

          {onMessage ? (
            <TouchableOpacity
              activeOpacity={0.7}
              style={[styles.crudBtn, styles.messageButton]}
              onPress={onMessage}
            >
              <Text style={styles.messageButtonText}>💬 Alert</Text>
            </TouchableOpacity>
          ) : null}

          {onEdit ? (
            <TouchableOpacity
              activeOpacity={0.7}
              style={[styles.crudBtn, styles.editButton]}
              onPress={onEdit}
            >
              <Text style={styles.editButtonText}>✏️ Edit</Text>
            </TouchableOpacity>
          ) : null}

          {onDelete ? (
            <TouchableOpacity
              activeOpacity={0.7}
              style={[styles.crudBtn, styles.deleteButton]}
              onPress={onDelete}
            >
              <Text style={styles.deleteButtonText}>🗑️ Delete</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  cardContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 12,
    marginVertical: 5,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  leftSection: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 8,
  },
  iconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#F1F5F9',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  iconText: {
    fontSize: 20,
  },
  infoContainer: {
    flex: 1,
  },
  nameText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
  },
  roleText: {
    fontSize: 11,
    color: '#64748B',
    fontWeight: '600',
    marginTop: 1,
  },
  phoneText: {
    fontSize: 13,
    color: '#DC2626',
    fontWeight: '700',
    marginTop: 2,
  },
  availabilityText: {
    fontSize: 10,
    color: '#16A34A',
    fontWeight: '600',
    marginTop: 1,
  },
  inlineActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  actionButton: {
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  crudActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  crudBtn: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 6,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  callButton: {
    backgroundColor: '#16A34A',
  },
  callButtonText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  messageButton: {
    backgroundColor: '#0F172A',
  },
  messageButtonText: {
    color: '#F8FAFC',
    fontSize: 11,
    fontWeight: '600',
  },
  editButton: {
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  editButtonText: {
    color: '#1D4ED8',
    fontSize: 11,
    fontWeight: '700',
  },
  deleteButton: {
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  deleteButtonText: {
    color: '#DC2626',
    fontSize: 11,
    fontWeight: '700',
  },
});
