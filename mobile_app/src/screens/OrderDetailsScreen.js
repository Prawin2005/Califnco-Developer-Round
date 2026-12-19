import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { StatusPill } from '../components/CommonUi';
import { statusTone } from './OrdersScreen';
import { useTheme } from '../theme/theme';

export function OrderDetailsScreen({ route }) {
  const { order } = route.params;
  const { colors } = useTheme();
  const oid = order.orderId || order.id;
  const items = Array.isArray(order.items) ? order.items : [];
  const totalUnits = items.reduce((s, it) => s + Number(it.quantity || 0), 0);

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{ padding: 16, gap: 12 }}
    >
      <View
        style={[
          styles.card,
          { backgroundColor: colors.card, borderColor: colors.border },
        ]}
      >
        <View style={styles.rowBetween}>
          <Text style={[styles.orderId, { color: colors.text }]}>{oid}</Text>
          <StatusPill
            label={String(order.orderStatus || 'placed').toUpperCase()}
            tone={statusTone(order.orderStatus)}
          />
        </View>
        <Text style={{ color: colors.textMuted, fontSize: 12.5, marginTop: 6 }}>
          Role: {String(order.customerRole || 'customer').toUpperCase()}
        </Text>
        <Text style={{ color: colors.deepBlue, fontWeight: '600', fontSize: 13, marginTop: 6 }}>
          Payment: {order.paymentMethod} ({order.paymentStatus})
        </Text>
        {order.paymentId && (
          <Text style={{ color: colors.textMuted, fontSize: 12, marginTop: 4 }}>
            Razorpay Payment ID: {order.paymentId}
          </Text>
        )}
      </View>

      <View
        style={[
          styles.card,
          { backgroundColor: colors.card, borderColor: colors.border },
        ]}
      >
        <Text style={[styles.sectionTitle, { color: colors.text }]}>
          Delivery Address
        </Text>
        <Text style={{ color: colors.textMuted, fontSize: 13.5, lineHeight: 20 }}>
          {order.deliveryAddress}
        </Text>
        {order.deliveryLat != null && order.deliveryLng != null && (
          <Text style={{ color: colors.primary, fontSize: 12, marginTop: 4 }}>
            GPS: {Number(order.deliveryLat).toFixed(5)},{' '}
            {Number(order.deliveryLng).toFixed(5)}
          </Text>
        )}
      </View>

      <View
        style={[
          styles.card,
          { backgroundColor: colors.card, borderColor: colors.border },
        ]}
      >
        <Text style={[styles.sectionTitle, { color: colors.text }]}>
          Items ({totalUnits} unit{totalUnits === 1 ? '' : 's'})
        </Text>
        {items.map((it, idx) => (
          <View key={`${oid}-${idx}`} style={styles.itemRow}>
            <View style={{ flex: 1 }}>
              <Text style={{ color: colors.text, fontWeight: '600', fontSize: 13.5 }}>
                {it.name}
              </Text>
              <Text style={{ color: colors.textMuted, fontSize: 12 }}>
                ₹{Number(it.unitPrice || 0).toLocaleString('en-IN')} × {it.quantity}
              </Text>
            </View>
            <Text style={{ color: colors.text, fontWeight: '700' }}>
              ₹{Number(it.lineTotal || 0).toLocaleString('en-IN')}
            </Text>
          </View>
        ))}
        <View style={[styles.divider, { backgroundColor: colors.border }]} />
        <View style={styles.rowBetween}>
          <Text style={{ color: colors.text, fontSize: 16, fontWeight: '700' }}>
            Total
          </Text>
          <Text style={{ color: colors.primary, fontSize: 20, fontWeight: '800' }}>
            ₹{Number(order.subtotal || 0).toLocaleString('en-IN')}
          </Text>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: 16, padding: 16 },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  orderId: { fontWeight: '800', fontSize: 15, flex: 1 },
  sectionTitle: { fontSize: 15, fontWeight: '700', marginBottom: 8 },
  itemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
    gap: 10,
  },
  divider: { height: 1, marginVertical: 10 },
});
