import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { canAccessWholesalePricing, USER_ROLES } from '../constants/schema';
import {
  checkFirestoreHealth,
  friendlyFirebaseError,
  signOut,
  updateUserProfile,
} from '../services/authService';
import { KeyboardAwareScroll, StatusPill } from '../components/CommonUi';
import { useTheme } from '../theme/theme';

export function ProfileScreen({ user }) {
  const { colors, isDark, setDarkMode } = useTheme();
  const phoneRef = useRef(null);
  const [name, setName] = useState(user.name || '');
  const [phone, setPhone] = useState(user.phone || '');
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState(null);
  const [checkingHealth, setCheckingHealth] = useState(false);
  const [healthText, setHealthText] = useState(null);

  useEffect(() => {
    setName(user.name || '');
    setPhone(user.phone || '');
  }, [user.name, user.phone]);

  async function handleSave() {
    if (!name.trim() || phone.replace(/\D/g, '').length < 10) {
      setSaveMessage('Enter a valid name and 10+ digit phone number.');
      return;
    }
    setSaving(true);
    setSaveMessage(null);
    try {
      await updateUserProfile(user.uid, { name, phone });
      setSaveMessage('Profile updated in Firestore.');
    } catch (err) {
      setSaveMessage(friendlyFirebaseError(err));
    } finally {
      setSaving(false);
    }
  }

  async function handleHealthCheck() {
    setCheckingHealth(true);
    setHealthText(null);
    try {
      const data = await checkFirestoreHealth();
      setHealthText(
        data
          ? `Firestore OK: ${JSON.stringify(data)}`
          : 'Connected (system_health/connection_test missing)',
      );
    } catch (err) {
      setHealthText(friendlyFirebaseError(err));
    } finally {
      setCheckingHealth(false);
    }
  }

  const roleLabel =
    user.role === USER_ROLES.DEALER
      ? `Dealer • ${user.dealerStatus || 'pending'}`
      : String(user.role || 'customer').toUpperCase();
  const initial = (user.name || 'C').trim()[0]?.toUpperCase() || 'C';

  return (
    <KeyboardAwareScroll
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{ padding: 16, gap: 14 }}
    >
      <View
        style={[
          styles.card,
          styles.headerCard,
          { backgroundColor: colors.card, borderColor: colors.border },
        ]}
      >
        <View style={[styles.avatar, { backgroundColor: colors.primary }]}>
          <Text style={styles.avatarText}>{initial}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[styles.userName, { color: colors.text }]}>
            {user.name || 'Califnco Member'}
          </Text>
          <Text style={{ color: colors.textMuted, fontSize: 13, marginBottom: 8 }}>
            {user.email}
          </Text>
          <StatusPill
            label={roleLabel}
            tone={canAccessWholesalePricing(user) ? 'ok' : 'blue'}
          />
        </View>
      </View>

      <View
        style={[
          styles.card,
          { backgroundColor: colors.card, borderColor: colors.border },
        ]}
      >
        <Text style={[styles.sectionTitle, { color: colors.text }]}>
          Account Details
        </Text>
        <Text style={[styles.label, { color: colors.text }]}>
          Full Name / Business Name
        </Text>
        <TextInput
          value={name}
          onChangeText={setName}
          editable={!saving}
          returnKeyType="next"
          submitBehavior="submit"
          onSubmitEditing={() => phoneRef.current?.focus()}
          style={[
            styles.input,
            {
              backgroundColor: colors.surfaceMuted,
              borderColor: colors.inputBorder,
              color: colors.text,
            },
          ]}
        />
        <Text style={[styles.label, { color: colors.text }]}>Phone Number</Text>
        <TextInput
          ref={phoneRef}
          value={phone}
          onChangeText={setPhone}
          keyboardType="phone-pad"
          editable={!saving}
          returnKeyType="done"
          onSubmitEditing={handleSave}
          style={[
            styles.input,
            {
              backgroundColor: colors.surfaceMuted,
              borderColor: colors.inputBorder,
              color: colors.text,
            },
          ]}
        />
        {saveMessage && (
          <Text style={{ color: colors.deepBlue, fontSize: 13, marginTop: 8 }}>
            {saveMessage}
          </Text>
        )}
        <TouchableOpacity
          disabled={saving}
          onPress={handleSave}
          style={[styles.primaryBtn, { backgroundColor: colors.primary }]}
        >
          {saving ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.primaryBtnText}>Save Profile</Text>
          )}
        </TouchableOpacity>
      </View>

      <View
        style={[
          styles.card,
          { backgroundColor: colors.card, borderColor: colors.border },
        ]}
      >
        <Text style={[styles.sectionTitle, { color: colors.text }]}>
          Preferences &amp; Firebase Session
        </Text>
        <Text style={{ color: colors.textMuted, fontSize: 12, marginBottom: 10 }}>
          UID: {user.uid}
        </Text>

        <View style={styles.switchRow}>
          <View>
            <Text style={{ color: colors.text, fontWeight: '700', fontSize: 14 }}>
              Dark Mode
            </Text>
            <Text style={{ color: colors.textMuted, fontSize: 12 }}>
              Switch light/dark appearance
            </Text>
          </View>
          <Switch value={isDark} onValueChange={setDarkMode} />
        </View>

        {healthText && (
          <Text style={{ color: colors.deepBlue, fontSize: 12.5, marginTop: 8 }}>
            {healthText}
          </Text>
        )}

        <TouchableOpacity
          disabled={checkingHealth}
          onPress={handleHealthCheck}
          style={[styles.outlineBtn, { borderColor: colors.inputBorder }]}
        >
          <Text style={{ color: colors.primary, fontWeight: '700' }}>
            {checkingHealth
              ? 'Checking Firestore...'
              : 'Verify Firestore Connection'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => signOut()}
          style={[styles.outlineBtn, { borderColor: colors.badgeErrText }]}
        >
          <Text style={{ color: colors.badgeErrText, fontWeight: '700' }}>
            Sign Out
          </Text>
        </TouchableOpacity>
      </View>
    </KeyboardAwareScroll>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: 16, padding: 16 },
  headerCard: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: '#FFFFFF', fontSize: 22, fontWeight: '800' },
  userName: { fontSize: 17, fontWeight: '800' },
  sectionTitle: { fontSize: 16, fontWeight: '700', marginBottom: 8 },
  label: { fontSize: 13, fontWeight: '600', marginTop: 8, marginBottom: 5 },
  input: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
  },
  primaryBtn: {
    marginTop: 14,
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
  },
  primaryBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 14.5 },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
  },
  outlineBtn: {
    marginTop: 10,
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
});
