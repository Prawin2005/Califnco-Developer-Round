import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import RazorpayCheckout from 'react-native-razorpay';
import { KeyboardAwareScroll } from '../components/CommonUi';
import localEnv from '../config/localEnv';
import { canAccessWholesalePricing } from '../constants/schema';
import { computeCartUnitPrice, useCart } from '../services/cartService';
import { placeOrder, validateOrderItems } from '../services/orderService';
import { useTheme } from '../theme/theme';

const RAZORPAY_KEY = String(localEnv?.RAZORPAY_KEY_ID || '').trim();
const HAS_RAZORPAY_TEST_KEY = RAZORPAY_KEY.startsWith('rzp_test_');

export function CheckoutScreen({ user, route, navigation }) {
  const { colors } = useTheme();
  const cart = useCart();

  const [address, setAddress] = useState('');
  const [coords, setCoords] = useState(null);
  const [paymentMethod, setPaymentMethod] = useState(
    HAS_RAZORPAY_TEST_KEY ? 'razorpay_test' : 'cod',
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [completedOrder, setCompletedOrder] = useState(null);

  useEffect(() => {
    const selected = route.params?.selectedAddress;
    if (selected) {
      setAddress(selected.address || '');
      setCoords({ lat: selected.lat, lng: selected.lng });
      setError(null);
    }
  }, [route.params?.selectedAddress]);

  async function handleCheckout() {
    setError(null);
    const cleanAddress = address.trim();
    if (cleanAddress.length < 8) {
      setError('Please enter a complete delivery address (or pick on OpenStreetMap).');
      return;
    }
    if (cart.isEmpty) {
      setError('Your cart is empty.');
      return;
    }
    if (paymentMethod === 'razorpay_test' && !HAS_RAZORPAY_TEST_KEY) {
      setError(
        'Razorpay Test Key (RAZORPAY_KEY_ID=rzp_test_...) is not configured in mobile_app/.env.json. Add a test key or choose Cash on Delivery.',
      );
      return;
    }

    setSubmitting(true);
    try {
      const validated = await validateOrderItems(user, cart.items);

      if (paymentMethod === 'cod') {
        const order = await placeOrder({
          user,
          validatedPricing: validated,
          deliveryAddress: cleanAddress,
          paymentMethod: 'cod',
          paymentStatus: 'pending',
          deliveryLat: coords?.lat ?? null,
          deliveryLng: coords?.lng ?? null,
        });
        cart.clearCart();
        setCompletedOrder(order);
        setSubmitting(false);
        return;
      }

      const options = {
        key: RAZORPAY_KEY,
        amount: Math.round(validated.subtotal * 100),
        currency: 'INR',
        name: 'Califnco Pure Water',
        description: `${
          canAccessWholesalePricing(user) ? 'Wholesale' : 'Retail'
        } Order (${cart.totalUnits} units)`,
        prefill: {
          name: user.name,
          email: user.email,
          contact: user.phone,
        },
        theme: { color: '#0284C7' },
      };

      const paymentRes = await RazorpayCheckout.open(options);
      const order = await placeOrder({
        user,
        validatedPricing: validated,
        deliveryAddress: cleanAddress,
        paymentMethod: 'razorpay_test',
        paymentStatus: 'paid',
        paymentId: paymentRes.razorpay_payment_id,
        deliveryLat: coords?.lat ?? null,
        deliveryLng: coords?.lng ?? null,
      });
      cart.clearCart();
      setCompletedOrder(order);
    } catch (err) {
      const msg =
        err?.description ||
        err?.error?.description ||
        err?.message ||
        'Payment or order placement cancelled/failed.';
      setError(
        paymentMethod === 'razorpay_test'
          ? `Razorpay payment not completed: ${msg}. No order was placed.`
          : msg,
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (completedOrder) {
    return (
      <View style={[styles.screen, styles.centerWrap, { backgroundColor: colors.background }]}>
        <View
          style={[
            styles.card,
            styles.confirmCard,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          <View style={[styles.okCircle, { backgroundColor: colors.badgeOkBg }]}>
            <Text style={{ fontSize: 28, color: colors.badgeOkText }}>✓</Text>
          </View>
          <Text style={[styles.confirmTitle, { color: colors.text }]}>
            Order Saved to Firestore!
          </Text>
          <Text style={[styles.monoId, { color: colors.primary }]}>
            Order ID: {completedOrder.orderId}
          </Text>
          {completedOrder.paymentId && (
            <Text style={{ fontSize: 12, color: colors.textMuted, marginTop: 4 }}>
              Payment ID: {completedOrder.paymentId}
            </Text>
          )}
          <Text
            style={{
              fontSize: 15,
              fontWeight: '700',
              color: colors.text,
              marginTop: 10,
            }}
          >
            Total: ₹{Number(completedOrder.subtotal).toLocaleString('en-IN')} (
            {String(completedOrder.paymentStatus).toUpperCase()})
          </Text>
          <Text
            style={{
              fontSize: 13,
              color: colors.textMuted,
              textAlign: 'center',
              marginTop: 6,
            }}
          >
            {completedOrder.deliveryAddress}
          </Text>
          <TouchableOpacity
            onPress={() =>
              navigation.navigate('Tabs', { screen: 'Orders' })
            }
            style={[styles.primaryBtn, { backgroundColor: colors.primary }]}
          >
            <Text style={styles.primaryBtnText}>View Orders</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <KeyboardAwareScroll
      style={[styles.screen, { backgroundColor: colors.background }]}
      contentContainerStyle={{ padding: 16, gap: 14 }}
    >
      <View
        style={[
          styles.card,
          { backgroundColor: colors.card, borderColor: colors.border },
        ]}
      >
        <View style={styles.rowBetween}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            Delivery Address
          </Text>
          <TouchableOpacity
            disabled={submitting}
            onPress={() =>
              navigation.navigate('AddressPicker', {
                initialAddress: address,
                returnTo: 'Checkout',
              })
            }
          >
            <Text style={{ color: colors.primary, fontWeight: '700' }}>
              🗺️ Pick on Map
            </Text>
          </TouchableOpacity>
        </View>

        <TextInput
          value={address}
          onChangeText={setAddress}
          multiline
          editable={!submitting}
          placeholder="Enter full delivery address or pick on OpenStreetMap"
          placeholderTextColor={colors.textMuted}
          style={[
            styles.input,
            {
              backgroundColor: colors.surfaceMuted,
              borderColor: colors.inputBorder,
              color: colors.text,
            },
          ]}
        />
        {coords && (
          <Text style={{ color: colors.deepBlue, fontSize: 12, marginTop: 6, fontWeight: '600' }}>
            Map coordinates: {coords.lat.toFixed(5)}, {coords.lng.toFixed(5)}
          </Text>
        )}
      </View>

      <View
        style={[
          styles.card,
          { backgroundColor: colors.card, borderColor: colors.border },
        ]}
      >
        <Text style={[styles.sectionTitle, { color: colors.text, marginBottom: 10 }]}>
          Payment Method
        </Text>
        {[
          {
            key: 'razorpay_test',
            title: 'Razorpay (Test Mode)',
            sub: HAS_RAZORPAY_TEST_KEY
              ? `Test key configured (${RAZORPAY_KEY.slice(0, 12)}...)`
              : 'Add RAZORPAY_KEY_ID=rzp_test_... to .env.json to enable',
          },
          {
            key: 'cod',
            title: 'Cash on Delivery (COD)',
            sub: 'Pay when your water purifier order arrives',
          },
        ].map((opt) => {
          const selected = paymentMethod === opt.key;
          return (
            <TouchableOpacity
              key={opt.key}
              disabled={submitting}
              onPress={() => {
                setPaymentMethod(opt.key);
                setError(null);
              }}
              style={[
                styles.radioRow,
                {
                  borderColor: selected ? colors.primary : colors.inputBorder,
                  backgroundColor: selected
                    ? colors.badgeBlueBg
                    : colors.surfaceMuted,
                },
              ]}
            >
              <View
                style={[
                  styles.radioDot,
                  {
                    borderColor: colors.primary,
                    backgroundColor: selected ? colors.primary : 'transparent',
                  },
                ]}
              />
              <View style={{ flex: 1 }}>
                <Text style={{ color: colors.text, fontWeight: '700', fontSize: 14 }}>
                  {opt.title}
                </Text>
                <Text style={{ color: colors.textMuted, fontSize: 12, marginTop: 2 }}>
                  {opt.sub}
                </Text>
              </View>
            </TouchableOpacity>
          );
        })}
      </View>

      <View
        style={[
          styles.card,
          { backgroundColor: colors.card, borderColor: colors.border },
        ]}
      >
        <Text style={[styles.sectionTitle, { color: colors.text, marginBottom: 10 }]}>
          Order Summary ({cart.totalUnits} unit{cart.totalUnits === 1 ? '' : 's'})
        </Text>
        {cart.items.map((it) => {
          const unit = computeCartUnitPrice(it, cart.isWholesale);
          return (
            <View key={it.productId} style={styles.summaryLine}>
              <Text style={{ flex: 1, color: colors.text, fontSize: 13.5 }}>
                {it.name} × {it.quantity}
              </Text>
              <Text style={{ color: colors.text, fontWeight: '700' }}>
                ₹{(unit * it.quantity).toLocaleString('en-IN')}
              </Text>
            </View>
          );
        })}
        <View style={[styles.divider, { backgroundColor: colors.border }]} />
        <View style={styles.rowBetween}>
          <Text style={{ color: colors.text, fontSize: 15.5, fontWeight: '700' }}>
            Subtotal
          </Text>
          <Text style={{ color: colors.primary, fontSize: 20, fontWeight: '800' }}>
            ₹{cart.subtotal.toLocaleString('en-IN')}
          </Text>
        </View>
      </View>

      {error && (
        <View
          style={[
            styles.errBox,
            { backgroundColor: colors.badgeErrBg, borderColor: colors.badgeErrText },
          ]}
        >
          <Text style={{ color: colors.badgeErrText, fontSize: 13 }}>{error}</Text>
        </View>
      )}

      <TouchableOpacity
        disabled={submitting}
        onPress={handleCheckout}
        style={[
          styles.primaryBtn,
          { backgroundColor: colors.primary, opacity: submitting ? 0.7 : 1 },
        ]}
      >
        {submitting ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : (
          <Text style={styles.primaryBtnText}>
            {paymentMethod === 'razorpay_test'
              ? `Pay ₹${cart.subtotal.toLocaleString('en-IN')} (Razorpay Test)`
              : `Place Order • ₹${cart.subtotal.toLocaleString('en-IN')}`}
          </Text>
        )}
      </TouchableOpacity>
    </KeyboardAwareScroll>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  centerWrap: { justifyContent: 'center', alignItems: 'center', padding: 20 },
  card: { borderWidth: 1, borderRadius: 16, padding: 16 },
  confirmCard: { width: '100%', maxWidth: 420, alignItems: 'center', padding: 24 },
  okCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  confirmTitle: { fontSize: 20, fontWeight: '800', marginBottom: 6 },
  monoId: { fontWeight: '700', fontSize: 13.5 },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sectionTitle: { fontSize: 16, fontWeight: '700' },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    minHeight: 74,
    marginTop: 8,
    fontSize: 14,
  },
  radioRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1.5,
    borderRadius: 12,
    padding: 12,
    marginBottom: 8,
  },
  radioDot: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2,
  },
  summaryLine: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 4,
    gap: 8,
  },
  divider: { height: 1, marginVertical: 10 },
  errBox: { borderWidth: 1, borderRadius: 12, padding: 12 },
  primaryBtn: {
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    width: '100%',
    marginTop: 4,
  },
  primaryBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 15 },
});
