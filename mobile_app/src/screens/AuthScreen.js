import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  BackHandler,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { KeyboardAwareScroll } from '../components/CommonUi';
import { USER_ROLES } from '../constants/schema';
import {
  friendlyFirebaseError,
  registerWithEmail,
  sendPasswordReset,
  signInWithEmail,
} from '../services/authService';
import { useTheme } from '../theme/theme';

function EyeIcon({ visible, color }) {
  return (
    <View style={eyeStyles.wrap}>
      <View style={[eyeStyles.outer, { borderColor: color }]}>
        <View style={[eyeStyles.pupil, { backgroundColor: color }]} />
      </View>
      {!visible && (
        <View style={[eyeStyles.slash, { backgroundColor: color }]} />
      )}
    </View>
  );
}

const eyeStyles = StyleSheet.create({
  wrap: {
    width: 24,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  outer: {
    width: 20,
    height: 12,
    borderWidth: 1.8,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pupil: {
    width: 5.5,
    height: 5.5,
    borderRadius: 3,
  },
  slash: {
    position: 'absolute',
    width: 22,
    height: 2,
    borderRadius: 1,
    transform: [{ rotate: '-38deg' }],
  },
});

export function AuthScreen() {
  const { colors } = useTheme();
  const [isSignUp, setIsSignUp] = useState(false);
  const [resetMode, setResetMode] = useState(false);
  const [role, setRole] = useState(USER_ROLES.CUSTOMER);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [resetNotice, setResetNotice] = useState(null);
  const scrollRef = useRef(null);
  const cardYRef = useRef(0);
  const fieldYRef = useRef({});
  const phoneRef = useRef(null);
  const emailRef = useRef(null);
  const passwordRef = useRef(null);
  const confirmPasswordRef = useRef(null);

  function goBackToSignIn() {
    setIsSignUp(false);
    setResetMode(false);
    setError(null);
    setResetNotice(null);
  }

  useEffect(() => {
    if (
      (!isSignUp && !resetMode) ||
      typeof BackHandler?.addEventListener !== 'function'
    ) {
      return undefined;
    }
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (submitting) {
        return true;
      }
      goBackToSignIn();
      return true;
    });
    return () => sub?.remove?.();
  }, [isSignUp, resetMode, submitting]);

  function recordFieldY(key) {
    return (e) => {
      fieldYRef.current[key] = e?.nativeEvent?.layout?.y || 0;
    };
  }

  function scrollToField(key) {
    setTimeout(() => {
      const targetY = Math.max(
        0,
        cardYRef.current + (fieldYRef.current[key] || 0) - 70,
      );
      scrollRef.current?.scrollTo?.({ y: targetY, animated: true });
    }, 120);
  }

  async function handleSubmit() {
    setError(null);
    setResetNotice(null);
    const cleanEmail = email.trim();
    if (!cleanEmail.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }

    if (resetMode) {
      setSubmitting(true);
      try {
        await sendPasswordReset(cleanEmail);
        setResetNotice(
          `Password reset link sent to ${cleanEmail} (if registered). Please check Inbox and Spam.`,
        );
      } catch (err) {
        setError(friendlyFirebaseError(err));
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (isSignUp) {
      if (!name.trim()) {
        setError('Please enter your name or business name.');
        return;
      }
      if (phone.replace(/\D/g, '').length < 10) {
        setError('Please enter a valid 10+ digit phone number.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }
    }

    setSubmitting(true);
    try {
      if (isSignUp) {
        await registerWithEmail({ name, email: cleanEmail, phone, password, role });
      } else {
        await signInWithEmail(cleanEmail, password);
      }
    } catch (err) {
      setError(friendlyFirebaseError(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <KeyboardAwareScroll
        ref={scrollRef}
        contentContainerStyle={styles.scrollContent}
      >
        <View style={styles.brandWrap}>
          <View style={[styles.logoBox, { backgroundColor: colors.primary }]}>
            <Text style={styles.logoDrop}>💧</Text>
          </View>
          <Text style={[styles.brandTitle, { color: colors.text }]}>
            Califnco Pure Water
          </Text>
          <Text style={[styles.brandSub, { color: colors.textMuted }]}>
            RO Purifiers, Dispensers, Pumps &amp; Genuine Spares
          </Text>
        </View>

        <View
          onLayout={(e) => {
            cardYRef.current = e?.nativeEvent?.layout?.y || 0;
          }}
          style={[
            styles.card,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          {(isSignUp || resetMode) && (
            <TouchableOpacity
              disabled={submitting}
              onPress={goBackToSignIn}
              accessibilityRole="button"
              accessibilityLabel="Back to Sign In"
              style={[
                styles.topBackBtn,
                {
                  backgroundColor: colors.surfaceMuted,
                  borderColor: colors.inputBorder,
                },
              ]}
            >
              <Text style={[styles.topBackText, { color: colors.primary }]}>
                ← Back to Sign In
              </Text>
            </TouchableOpacity>
          )}

          {resetMode ? (
            <View style={styles.resetHeader}>
              <Text style={[styles.resetTitle, { color: colors.text }]}>
                Reset Password
              </Text>
              <Text style={{ fontSize: 13, color: colors.textMuted, marginTop: 4 }}>
                Enter your registered email address to receive a password reset
                link.
              </Text>
            </View>
          ) : (
            <View
              style={[
                styles.segmentRow,
                {
                  backgroundColor: colors.surfaceMuted,
                  borderColor: colors.inputBorder,
                },
              ]}
            >
              {[
                { label: 'Sign In', val: false },
                { label: 'Create Account', val: true },
              ].map((tab) => {
                const active = isSignUp === tab.val;
                return (
                  <TouchableOpacity
                    key={tab.label}
                    disabled={submitting}
                    onPress={() => {
                      setIsSignUp(tab.val);
                      setError(null);
                      setResetNotice(null);
                    }}
                    style={[
                      styles.segmentBtn,
                      active && { backgroundColor: colors.primary },
                    ]}
                  >
                    <Text
                      style={[
                        styles.segmentText,
                        { color: active ? '#FFFFFF' : colors.text },
                      ]}
                    >
                      {tab.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          )}

          {isSignUp && !resetMode && (
            <>
              <Text style={[styles.label, { color: colors.text }]}>
                Account Type
              </Text>
              <View style={styles.roleRow}>
                {[
                  {
                    key: USER_ROLES.CUSTOMER,
                    title: 'Customer',
                    sub: 'Retail & service',
                  },
                  {
                    key: USER_ROLES.DEALER,
                    title: 'Dealer',
                    sub: 'Wholesale orders',
                  },
                ].map((opt) => {
                  const selected = role === opt.key;
                  return (
                    <TouchableOpacity
                      key={opt.key}
                      disabled={submitting}
                      onPress={() => setRole(opt.key)}
                      style={[
                        styles.roleCard,
                        {
                          backgroundColor: selected
                            ? colors.badgeBlueBg
                            : colors.surfaceMuted,
                          borderColor: selected
                            ? colors.primary
                            : colors.inputBorder,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.roleTitle,
                          { color: selected ? colors.deepBlue : colors.text },
                        ]}
                      >
                        {opt.title}
                      </Text>
                      <Text style={{ fontSize: 12, color: colors.textMuted }}>
                        {opt.sub}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              {role === USER_ROLES.DEALER && (
                <View
                  style={[
                    styles.infoBanner,
                    {
                      backgroundColor: colors.badgeBlueBg,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <Text style={{ fontSize: 12.5, color: colors.badgeBlueText }}>
                    New dealer accounts start as pending until approved by an
                    admin.
                  </Text>
                </View>
              )}

              <Text
                onLayout={recordFieldY('name')}
                style={[styles.label, { color: colors.text }]}
              >
                {role === USER_ROLES.DEALER
                  ? 'Business / Contact Name'
                  : 'Full Name'}
              </Text>
              <TextInput
                value={name}
                onChangeText={setName}
                placeholder="Enter name"
                placeholderTextColor={colors.textMuted}
                editable={!submitting}
                returnKeyType="next"
                submitBehavior="submit"
                onFocus={() => scrollToField('name')}
                onSubmitEditing={() => phoneRef.current?.focus()}
                style={[
                  styles.input,
                  {
                    color: colors.text,
                    backgroundColor: colors.surfaceMuted,
                    borderColor: colors.inputBorder,
                  },
                ]}
              />

              <Text
                onLayout={recordFieldY('phone')}
                style={[styles.label, { color: colors.text }]}
              >
                Phone Number
              </Text>
              <TextInput
                ref={phoneRef}
                value={phone}
                onChangeText={setPhone}
                placeholder="10-digit mobile number"
                placeholderTextColor={colors.textMuted}
                keyboardType="phone-pad"
                editable={!submitting}
                returnKeyType="next"
                submitBehavior="submit"
                onFocus={() => scrollToField('phone')}
                onSubmitEditing={() => emailRef.current?.focus()}
                style={[
                  styles.input,
                  {
                    color: colors.text,
                    backgroundColor: colors.surfaceMuted,
                    borderColor: colors.inputBorder,
                  },
                ]}
              />
            </>
          )}

          <Text
            onLayout={recordFieldY('email')}
            style={[styles.label, { color: colors.text }]}
          >
            Email Address
          </Text>
          <TextInput
            ref={emailRef}
            value={email}
            onChangeText={setEmail}
            placeholder="you@example.com"
            placeholderTextColor={colors.textMuted}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            editable={!submitting}
            returnKeyType={resetMode ? 'done' : 'next'}
            submitBehavior={resetMode ? 'blurAndSubmit' : 'submit'}
            onFocus={() => scrollToField('email')}
            onSubmitEditing={() =>
              resetMode ? handleSubmit() : passwordRef.current?.focus()
            }
            style={[
              styles.input,
              {
                color: colors.text,
                backgroundColor: colors.surfaceMuted,
                borderColor: colors.inputBorder,
              },
            ]}
          />

          {!resetMode && (
            <>
              <View onLayout={recordFieldY('password')} style={styles.labelRow}>
                <Text style={[styles.label, { color: colors.text, marginTop: 0, marginBottom: 0 }]}>
                  Password
                </Text>
                {!isSignUp && (
                  <TouchableOpacity
                    disabled={submitting}
                    onPress={() => {
                      setResetMode(true);
                      setError(null);
                      setResetNotice(null);
                    }}
                  >
                    <Text style={[styles.linkText, { color: colors.primary }]}>
                      Forgot Password?
                    </Text>
                  </TouchableOpacity>
                )}
              </View>
              <View
                style={[
                  styles.passwordWrap,
                  {
                    backgroundColor: colors.surfaceMuted,
                    borderColor: colors.inputBorder,
                  },
                ]}
              >
                <TextInput
                  ref={passwordRef}
                  value={password}
                  onChangeText={setPassword}
                  placeholder="Minimum 6 characters"
                  placeholderTextColor={colors.textMuted}
                  secureTextEntry={!showPassword}
                  editable={!submitting}
                  returnKeyType={isSignUp ? 'next' : 'done'}
                  submitBehavior={isSignUp ? 'submit' : 'blurAndSubmit'}
                  onFocus={() => scrollToField('password')}
                  onSubmitEditing={() =>
                    isSignUp ? confirmPasswordRef.current?.focus() : handleSubmit()
                  }
                  style={[styles.passwordInput, { color: colors.text }]}
                />
                <TouchableOpacity
                  onPress={() => setShowPassword((prev) => !prev)}
                  style={styles.showBtn}
                  accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
                >
                  <EyeIcon
                    visible={showPassword}
                    color={showPassword ? colors.primary : colors.textMuted}
                  />
                </TouchableOpacity>
              </View>
            </>
          )}

          {isSignUp && !resetMode && (
            <>
              <Text
                onLayout={recordFieldY('confirmPassword')}
                style={[styles.label, { color: colors.text }]}
              >
                Confirm Password
              </Text>
              <View
                style={[
                  styles.passwordWrap,
                  {
                    backgroundColor: colors.surfaceMuted,
                    borderColor: colors.inputBorder,
                  },
                ]}
              >
                <TextInput
                  ref={confirmPasswordRef}
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                  placeholder="Re-enter password"
                  placeholderTextColor={colors.textMuted}
                  secureTextEntry={!showConfirmPassword}
                  editable={!submitting}
                  returnKeyType="done"
                  onFocus={() => scrollToField('confirmPassword')}
                  onSubmitEditing={handleSubmit}
                  style={[styles.passwordInput, { color: colors.text }]}
                />
                <TouchableOpacity
                  onPress={() => setShowConfirmPassword((prev) => !prev)}
                  style={styles.showBtn}
                  accessibilityLabel={
                    showConfirmPassword
                      ? 'Hide confirm password'
                      : 'Show confirm password'
                  }
                >
                  <EyeIcon
                    visible={showConfirmPassword}
                    color={
                      showConfirmPassword ? colors.primary : colors.textMuted
                    }
                  />
                </TouchableOpacity>
              </View>
            </>
          )}

          {resetNotice && (
            <View
              style={[
                styles.infoBanner,
                {
                  backgroundColor: colors.badgeBlueBg,
                  borderColor: colors.border,
                  marginTop: 14,
                },
              ]}
            >
              <Text style={{ color: colors.badgeBlueText, fontSize: 13 }}>
                {resetNotice}
              </Text>
            </View>
          )}

          {error && (
            <View
              style={[
                styles.errBox,
                {
                  backgroundColor: colors.badgeErrBg,
                  borderColor: colors.badgeErrText,
                },
              ]}
            >
              <Text style={{ color: colors.badgeErrText, fontSize: 13 }}>
                {error}
              </Text>
            </View>
          )}

          <TouchableOpacity
            disabled={submitting}
            onPress={handleSubmit}
            style={[
              styles.submitBtn,
              { backgroundColor: colors.primary, opacity: submitting ? 0.7 : 1 },
            ]}
          >
            {submitting ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.submitText}>
                {resetMode
                  ? 'Send Password Reset Link'
                  : isSignUp
                    ? `Create ${
                        role === USER_ROLES.DEALER ? 'Dealer' : 'Customer'
                      } Account`
                    : 'Sign In'}
              </Text>
            )}
          </TouchableOpacity>

          {resetMode ? (
            <TouchableOpacity
              disabled={submitting}
              onPress={goBackToSignIn}
              style={styles.footerLinkWrap}
            >
              <Text style={[styles.linkText, { color: colors.primary }]}>
                ← Back to Sign In
              </Text>
            </TouchableOpacity>
          ) : (
            isSignUp && (
              <View style={styles.footerRow}>
                <TouchableOpacity
                  disabled={submitting}
                  onPress={goBackToSignIn}
                >
                  <Text style={[styles.linkText, { color: colors.primary }]}>
                    Already have an account? Sign In
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  disabled={submitting}
                  onPress={() => {
                    setResetMode(true);
                    setError(null);
                    setResetNotice(null);
                  }}
                >
                  <Text style={[styles.linkText, { color: colors.primary }]}>
                    Forgot Password?
                  </Text>
                </TouchableOpacity>
              </View>
            )
          )}
        </View>
      </KeyboardAwareScroll>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 20,
  },
  brandWrap: {
    alignItems: 'center',
    marginBottom: 20,
  },
  logoBox: {
    width: 64,
    height: 64,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  logoDrop: { fontSize: 30 },
  brandTitle: { fontSize: 24, fontWeight: '800' },
  brandSub: { fontSize: 13, textAlign: 'center', marginTop: 4 },
  card: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 18,
  },
  segmentRow: {
    flexDirection: 'row',
    borderRadius: 12,
    borderWidth: 1,
    padding: 4,
    marginBottom: 14,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 9,
    alignItems: 'center',
  },
  segmentText: { fontWeight: '700', fontSize: 13.5 },
  label: { fontSize: 13, fontWeight: '600', marginBottom: 6, marginTop: 10 },
  roleRow: { flexDirection: 'row', gap: 10 },
  roleCard: {
    flex: 1,
    borderWidth: 1.5,
    borderRadius: 12,
    padding: 12,
  },
  roleTitle: { fontWeight: '800', fontSize: 14, marginBottom: 2 },
  infoBanner: {
    borderWidth: 1,
    borderRadius: 10,
    padding: 10,
    marginTop: 10,
  },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14.5,
  },
  passwordWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 12,
    paddingLeft: 14,
    paddingRight: 6,
  },
  passwordInput: {
    flex: 1,
    paddingVertical: 12,
    fontSize: 14.5,
  },
  showBtn: { paddingHorizontal: 10, paddingVertical: 8 },
  errBox: {
    borderWidth: 1,
    borderRadius: 10,
    padding: 12,
    marginTop: 14,
  },
  submitBtn: {
    marginTop: 18,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  submitText: { color: '#FFFFFF', fontWeight: '700', fontSize: 15 },
  topBackBtn: {
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginBottom: 12,
  },
  topBackText: { fontSize: 12.5, fontWeight: '700' },
  resetHeader: { marginBottom: 8 },
  resetTitle: { fontSize: 19, fontWeight: '800' },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 10,
    marginBottom: 6,
  },
  linkText: { fontSize: 13, fontWeight: '700' },
  footerLinkWrap: { marginTop: 14, alignItems: 'center' },
  footerRow: {
    marginTop: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
  },
});
