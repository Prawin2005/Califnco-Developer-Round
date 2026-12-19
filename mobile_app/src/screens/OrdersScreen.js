import React, { useEffect, useState } from 'react';
import {
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { canAccessWholesalePricing } from '../constants/schema';
import { watchUserOrders } from '../services/orderService';
import { CenteredState, StatusPill } from '../components/CommonUi';
import { useTheme } from '../theme/theme';

export function statusTone(status) {
  if (status === 'delivered') return 'ok';
  if (status === 'cancelled') return 'err';
  if (status === 'confirmed' || status === 'processing' || status === 'shipped') {
    return 'blue';
  }
  return 'warn';
}

export function OrdersScreen({ user, navigation }) {
  const { colors } = useTheme();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    setLoading(true);
    const unsub = watchUserOrders(
      user.uid,
      (rows) => {
        setOrders(rows);
        setLoading(false);
        setError(null);
      },
      (err) => {
        setError(err?.message || 'Could not load orders.');
        setLoading(false);
      },
    );
    return () => unsub();
  }, [user.uid]);

  if (loading) {
    return (
      <CenteredState
        loading
        title="Loading Orders..."
        subtitle="Listening for real-time order updates"
      />
    );
  }

  if (error) {
    return <CenteredState title="Could Not Load Orders" subtitle={error} />;
  }

  if (orders.length === 0) {
    return (
      <CenteredState
        title={canAccessWholesalePricing(user) ? 'No Bulk Orders Yet' : 'No Orders Yet'}
        subtitle="Place an order from your cart and track live admin status updates right here."
      />
    );
  }

  return (
    <FlatList
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={{ padding: 14, gap: 10 }}
      data={orders}
      keyExtractor={(o) => o.orderId || o.id}
      renderItem={({ item }) => {
        const oid = item.orderId || item.id;
        const units = (item.items || []).reduce(
          (sum, x) => sum + Number(x.quantity || 0),
          0,
        );
        return (
          <TouchableOpacity
            onPress={() => navigation.navigate('OrderDetails', { order: item })}
            style={[
              styles.card,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
          >
            <View style={styles.topRow}>
              <Text style={[styles.orderId, { color: colors.text }]}>{oid}</Text>
              <StatusPill
                label={String(item.orderStatus || 'placed').toUpperCase()}
                tone={statusTone(item.orderStatus)}
              />
            </View>
            <Text style={{ color: colors.textMuted, fontSize: 13, marginTop: 6 }}>
              {units} unit{units === 1 ? '' : 's'} • {item.paymentMethod} (
              {item.paymentStatus})
            </Text>
            <View style={styles.bottomRow}>
              <Text
                numberOfLines={1}
                style={{ flex: 1, color: colors.textMuted, fontSize: 12.5 }}
              >
                {item.deliveryAddress}
              </Text>
              <Text style={{ color: colors.primary, fontWeight: '800', fontSize: 16 }}>
                ₹{Number(item.subtotal || 0).toLocaleString('en-IN')}
              </Text>
            </View>
          </TouchableOpacity>
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: 14, padding: 14 },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  orderId: { fontWeight: '800', fontSize: 13.5, flex: 1 },
  bottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
    gap: 10,
  },
});
