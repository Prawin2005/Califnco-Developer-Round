import React, { forwardRef, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Keyboard,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useTheme } from '../theme/theme';
import { markNotificationRead } from '../services/notificationService';

export function StatusPill({ label, tone = 'blue' }) {
  const { colors } = useTheme();
  const palette = {
    ok: { bg: colors.badgeOkBg, fg: colors.badgeOkText },
    warn: { bg: colors.badgeWarnBg, fg: colors.badgeWarnText },
    err: { bg: colors.badgeErrBg, fg: colors.badgeErrText },
    blue: { bg: colors.badgeBlueBg, fg: colors.badgeBlueText },
  }[tone] || { bg: colors.badgeBlueBg, fg: colors.badgeBlueText };

  return (
    <View style={[styles.pill, { backgroundColor: palette.bg }]}>
      <Text style={[styles.pillText, { color: palette.fg }]}>{label}</Text>
    </View>
  );
}

export function CenteredState({ title, subtitle, loading = false, actionLabel, onAction }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.centerWrap, { backgroundColor: colors.background }]}>
      <View
        style={[
          styles.stateCard,
          { backgroundColor: colors.card, borderColor: colors.border },
        ]}
      >
        {loading && (
          <ActivityIndicator
            size="large"
            color={colors.primary}
            style={{ marginBottom: 14 }}
          />
        )}
        <Text style={[styles.stateTitle, { color: colors.text }]}>{title}</Text>
        <Text style={[styles.stateSub, { color: colors.textMuted }]}>
          {subtitle}
        </Text>
        {actionLabel && onAction && (
          <TouchableOpacity
            style={[styles.primaryBtn, { backgroundColor: colors.primary }]}
            onPress={onAction}
          >
            <Text style={styles.primaryBtnText}>{actionLabel}</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

export function NotificationsBell({ notifications }) {
  const { colors } = useTheme();
  const [visible, setVisible] = React.useState(false);
  const unreadCount = notifications.filter((n) => !n.isRead).length;

  return (
    <>
      <TouchableOpacity
        onPress={() => setVisible(true)}
        style={styles.bellBtn}
        accessibilityLabel="Notifications"
      >
        <Text style={styles.bellIcon}>🔔</Text>
        {unreadCount > 0 && (
          <View style={styles.bellBadge}>
            <Text style={styles.bellBadgeText}>{unreadCount}</Text>
          </View>
        )}
      </TouchableOpacity>

      <Modal
        visible={visible}
        animationType="slide"
        transparent
        onRequestClose={() => setVisible(false)}
      >
        <Pressable
          style={styles.modalBackdrop}
          onPress={() => setVisible(false)}
        >
          <Pressable
            style={[
              styles.modalSheet,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
            onPress={() => {}}
          >
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>
                Notifications ({notifications.length})
              </Text>
              <TouchableOpacity onPress={() => setVisible(false)}>
                <Text style={{ color: colors.primary, fontWeight: '700' }}>
                  Close
                </Text>
              </TouchableOpacity>
            </View>

            <ScrollView style={{ maxHeight: 380 }}>
              {notifications.length === 0 ? (
                <Text
                  style={{
                    color: colors.textMuted,
                    textAlign: 'center',
                    paddingVertical: 24,
                  }}
                >
                  No notifications yet. Order status &amp; dealer approval
                  updates appear here in real time.
                </Text>
              ) : (
                notifications.map((item) => (
                  <View
                    key={item.id}
                    style={[
                      styles.notifItem,
                      {
                        backgroundColor: colors.surfaceMuted,
                        borderColor: colors.border,
                      },
                    ]}
                  >
                    <View style={{ flex: 1 }}>
                      <Text
                        style={[
                          styles.notifTitle,
                          {
                            color: colors.text,
                            fontWeight: item.isRead ? '600' : '800',
                          },
                        ]}
                      >
                        {item.title}
                      </Text>
                      <Text
                        style={[styles.notifBody, { color: colors.textMuted }]}
                      >
                        {item.body}
                      </Text>
                    </View>
                    {!item.isRead && (
                      <TouchableOpacity
                        onPress={() => markNotificationRead(item.id)}
                        style={styles.readBtn}
                      >
                        <Text
                          style={{
                            color: colors.primary,
                            fontWeight: '700',
                            fontSize: 12,
                          }}
                        >
                          Read
                        </Text>
                      </TouchableOpacity>
                    )}
                  </View>
                ))
              )}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  pill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    alignSelf: 'flex-start',
  },
  pillText: {
    fontSize: 11,
    fontWeight: '700',
  },
  centerWrap: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  stateCard: {
    width: '100%',
    maxWidth: 400,
    borderWidth: 1,
    borderRadius: 16,
    padding: 22,
    alignItems: 'center',
  },
  stateTitle: {
    fontSize: 18,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 6,
  },
  stateSub: {
    fontSize: 13.5,
    textAlign: 'center',
    lineHeight: 20,
  },
  primaryBtn: {
    marginTop: 16,
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 10,
    width: '100%',
    alignItems: 'center',
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14,
  },
  bellBtn: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    position: 'relative',
  },
  bellIcon: {
    fontSize: 19,
  },
  bellBadge: {
    position: 'absolute',
    top: 0,
    right: 4,
    backgroundColor: '#EF4444',
    borderRadius: 999,
    minWidth: 17,
    height: 17,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  bellBadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '800',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderWidth: 1,
    padding: 18,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '800',
  },
  notifItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 8,
    gap: 10,
  },
  notifTitle: {
    fontSize: 14,
    marginBottom: 2,
  },
  notifBody: {
    fontSize: 12.5,
  },
  readBtn: {
    paddingHorizontal: 8,
    paddingVertical: 6,
  },
});

export const KeyboardAwareScroll = forwardRef(function KeyboardAwareScroll(
  {
    children,
    contentContainerStyle,
    keyboardShouldPersistTaps = 'handled',
    ...props
  },
  ref,
) {
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  useEffect(() => {
    if (typeof Keyboard?.addListener !== 'function') {
      return undefined;
    }
    const showEvent =
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent =
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const showSub = Keyboard.addListener(showEvent, e => {
      setKeyboardHeight(e?.endCoordinates?.height || 0);
    });
    const hideSub = Keyboard.addListener(hideEvent, () => {
      setKeyboardHeight(0);
    });
    return () => {
      showSub?.remove?.();
      hideSub?.remove?.();
    };
  }, []);

  const flattened = StyleSheet.flatten(contentContainerStyle) || {};
  const baseBottom =
    typeof flattened.paddingBottom === 'number'
      ? flattened.paddingBottom
      : typeof flattened.paddingVertical === 'number'
        ? flattened.paddingVertical
        : typeof flattened.padding === 'number'
          ? flattened.padding
          : 16;

  return (
    <ScrollView
      ref={ref}
      keyboardShouldPersistTaps={keyboardShouldPersistTaps}
      contentContainerStyle={[
        contentContainerStyle,
        keyboardHeight > 0
          ? {
              paddingBottom: baseBottom + keyboardHeight + 28,
              justifyContent: 'flex-start',
            }
          : null,
      ]}
      {...props}
    >
      {children}
    </ScrollView>
  );
});
