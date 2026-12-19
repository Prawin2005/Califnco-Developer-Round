import React, { useState } from 'react';
import {
  FlatList,
  Image,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { resolveProductImageSource } from '../assets/productImages';
import { computeCartUnitPrice, useCart } from '../services/cartService';
import { CenteredState } from '../components/CommonUi';
import { useTheme } from '../theme/theme';

export function CartScreen({ navigation }) {
  const { colors } = useTheme();
  const cart = useCart();
  const [notice, setNotice] = useState(null);

  if (!cart.loaded) {
    return (
      <CenteredState
        loading
        title="Loading Cart..."
        subtitle="Restoring your saved items"
      />
    );
  }

  if (cart.isEmpty) {
    return (
      <CenteredState
        title={cart.isWholesale ? 'Bulk Order Cart is Empty' : 'Your Cart is Empty'}
        subtitle="Add purifiers, dispensers, pumps, filters, or spares from the catalogue to build your order."
      />
    );
  }

  function handleQty(item, nextQty) {
    const err = cart.updateQuantity(item.productId, nextQty);
    if (err) {
      setNotice(err);
      setTimeout(() => setNotice(null), 2200);
    }
  }

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      {notice && (
        <View style={[styles.noticeBar, { backgroundColor: colors.badgeWarnBg }]}>
          <Text style={{ color: colors.badgeWarnText, fontSize: 12.5 }}>
            {notice}
          </Text>
        </View>
      )}

      <FlatList
        data={cart.items}
        keyExtractor={(it) => it.productId}
        contentContainerStyle={{ padding: 14, gap: 10 }}
        renderItem={({ item }) => {
          const unitPrice = computeCartUnitPrice(item, cart.isWholesale);
          const lineTotal = unitPrice * item.quantity;
          return (
            <View
              style={[
                styles.card,
                { backgroundColor: colors.card, borderColor: colors.border },
              ]}
            >
              <Image
                source={resolveProductImageSource(item.imageUrl)}
                style={styles.thumb}
                resizeMode="contain"
              />
              <View style={{ flex: 1 }}>
                <Text
                  numberOfLines={2}
                  style={[styles.name, { color: colors.text }]}
                >
                  {item.name}
                </Text>
                <Text style={[styles.priceLine, { color: colors.primary }]}>
                  ₹{unitPrice.toLocaleString('en-IN')} × {item.quantity} = ₹
                  {lineTotal.toLocaleString('en-IN')}
                </Text>
                <View style={styles.controlsRow}>
                  <TouchableOpacity
                    onPress={() => handleQty(item, item.quantity - 1)}
                    style={[styles.qtyBtn, { borderColor: colors.inputBorder }]}
                  >
                    <Text style={{ color: colors.text, fontWeight: '700' }}>−</Text>
                  </TouchableOpacity>
                  <Text style={[styles.qtyText, { color: colors.text }]}>
                    {item.quantity}
                  </Text>
                  <TouchableOpacity
                    onPress={() => handleQty(item, item.quantity + 1)}
                    style={[styles.qtyBtn, { borderColor: colors.inputBorder }]}
                  >
                    <Text style={{ color: colors.text, fontWeight: '700' }}>+</Text>
                  </TouchableOpacity>

                  {cart.isWholesale && (
                    <TouchableOpacity
                      onPress={() => handleQty(item, item.quantity + 5)}
                      style={[
                        styles.bulkBtn,
                        {
                          backgroundColor: colors.surfaceMuted,
                          borderColor: colors.border,
                        },
                      ]}
                    >
                      <Text
                        style={{
                          color: colors.primary,
                          fontWeight: '700',
                          fontSize: 12,
                        }}
                      >
                        +5
                      </Text>
                    </TouchableOpacity>
                  )}

                  <TouchableOpacity
                    onPress={() => cart.removeItem(item.productId)}
                    style={styles.removeBtn}
                  >
                    <Text
                      style={{
                        color: colors.badgeErrText,
                        fontWeight: '700',
                        fontSize: 12.5,
                      }}
                    >
                      Remove
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          );
        }}
      />

      <View
        style={[
          styles.footer,
          { backgroundColor: colors.card, borderColor: colors.border },
        ]}
      >
        <View style={styles.subtotalRow}>
          <Text style={{ color: colors.textMuted, fontSize: 14.5, fontWeight: '600' }}>
            Subtotal ({cart.totalUnits} unit{cart.totalUnits === 1 ? '' : 's'})
          </Text>
          <Text style={[styles.subtotalValue, { color: colors.text }]}>
            ₹{cart.subtotal.toLocaleString('en-IN')}
          </Text>
        </View>
        <View style={styles.footerBtns}>
          <TouchableOpacity
            onPress={cart.clearCart}
            style={[styles.clearBtn, { borderColor: colors.inputBorder }]}
          >
            <Text style={{ color: colors.text, fontWeight: '700' }}>Clear</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => navigation.navigate('Checkout')}
            style={[styles.checkoutBtn, { backgroundColor: colors.primary }]}
          >
            <Text style={styles.checkoutText}>Proceed to Checkout</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  noticeBar: { paddingHorizontal: 14, paddingVertical: 8 },
  card: {
    flexDirection: 'row',
    gap: 12,
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
  },
  thumb: {
    width: 68,
    height: 68,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
  },
  name: { fontSize: 14, fontWeight: '700' },
  priceLine: { fontSize: 13, fontWeight: '700', marginTop: 4 },
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
    gap: 8,
  },
  qtyBtn: {
    width: 30,
    height: 30,
    borderWidth: 1,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtyText: { fontWeight: '700', minWidth: 20, textAlign: 'center' },
  bulkBtn: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 5,
  },
  removeBtn: { marginLeft: 'auto', paddingHorizontal: 6, paddingVertical: 4 },
  footer: {
    borderTopWidth: 1,
    padding: 14,
    gap: 10,
  },
  subtotalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  subtotalValue: { fontSize: 20, fontWeight: '800' },
  footerBtns: { flexDirection: 'row', gap: 10 },
  clearBtn: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 18,
    justifyContent: 'center',
  },
  checkoutBtn: {
    flex: 1,
    borderRadius: 10,
    paddingVertical: 13,
    alignItems: 'center',
  },
  checkoutText: { color: '#FFFFFF', fontWeight: '700', fontSize: 14.5 },
});
