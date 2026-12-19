import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { DEALER_STATUSES } from '../constants/schema';
import { StatusPill } from '../components/CommonUi';
import { useTheme } from '../theme/theme';

export function DealerGateScreen({ user }) {
  const { colors } = useTheme();
  const isRejected = user.dealerStatus === DEALER_STATUSES.REJECTED;

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{ padding: 16, gap: 14 }}
    >
      <View style={[styles.hero, { backgroundColor: colors.primary }]}>
        <View style={styles.topRow}>
          <Text style={styles.eyebrow}>DEALER VERIFICATION</Text>
          <StatusPill
            label={isRejected ? 'Rejected' : 'Pending Approval'}
            tone={isRejected ? 'err' : 'warn'}
          />
        </View>
        <Text style={styles.heroTitle}>{user.name}</Text>
        <Text style={styles.heroSub}>
          {isRejected
            ? 'Your dealer application was not approved by the administrator.'
            : 'Your dealer account is awaiting administrator approval. Wholesale pricing stays locked until approved.'}
        </Text>
      </View>

      <View
        style={[
          styles.card,
          { backgroundColor: colors.card, borderColor: colors.border },
        ]}
      >
        <Text style={[styles.cardTitle, { color: colors.text }]}>
          {isRejected ? 'Dealer Access Restricted' : 'Wholesale Pricing Locked'}
        </Text>
        <Text style={{ color: colors.textMuted, fontSize: 13.5, lineHeight: 20 }}>
          {isRejected
            ? 'Please contact Califnco support or update your profile details if this was unexpected.'
            : 'This screen listens live to Firestore. As soon as an admin approves your dealer application in the admin panel, wholesale features will unlock automatically.'}
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  hero: { borderRadius: 16, padding: 18 },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  eyebrow: { color: '#BAE6FD', fontSize: 11, fontWeight: '800', letterSpacing: 0.6 },
  heroTitle: { color: '#FFFFFF', fontSize: 20, fontWeight: '800' },
  heroSub: { color: '#E0F2FE', fontSize: 13, marginTop: 6, lineHeight: 19 },
  card: { borderWidth: 1, borderRadius: 16, padding: 18 },
  cardTitle: { fontSize: 16, fontWeight: '800', marginBottom: 8 },
});
