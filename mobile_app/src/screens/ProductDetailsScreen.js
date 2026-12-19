import React, { useState } from 'react';
import {
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { canAccessWholesalePricing } from '../constants/schema';
import { resolveProductImageSource } from '../assets/productImages';
import { useCart } from '../services/cartService';
import { categoryLabel, priceForUser } from '../services/productService';
import { StatusPill } from '../components/CommonUi';
import { useTheme } from '../theme/theme';

export function ProductDetailsScreen({ route, user, navigation }) {
  const { product } = route.params;
  const { colors } = useTheme();
  const cart = useCart();

  const [quantity, setQuantity] = useState(1);
  const [zoomed, setZoomed] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const isWholesale = canAccessWholesalePricing(user);
  const activePrice = priceForUser(product, user);
  const stock = Number(product.stock || 0);
  const inStock = product.isActive && stock > 0;
  const inCart = cart.quantityOf(product.id);

  function handleAdd() {
    const err = cart.addProduct(product, quantity);
    if (err) {
      setFeedback(err);
      return;
    }
    setFeedback(
      `Added ${quantity} × ${product.name} to your ${
        isWholesale ? 'bulk ' : ''
      }cart.`,
    );
    navigation.navigate('Tabs', {
      screen: isWholesale ? 'BulkOrder' : 'Cart',
    });
  }

  return (
    <ScrollView
      style={[styles.screen, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.content}
    >
      <TouchableOpacity
        activeOpacity={0.9}
        onPress={() => setZoomed((z) => !z)}
        style={[
          styles.imageCard,
          { backgroundColor: '#FFFFFF', borderColor: colors.border },
        ]}
      >
        <Image
          source={resolveProductImageSource(product.imageUrl)}
          style={[
            styles.image,
            zoomed && { transform: [{ scale: 1.35 }] },
          ]}
          resizeMode="contain"
        />
        <Text style={styles.zoomHint}>
          {zoomed ? 'Tap to reset zoom' : 'Tap image to zoom'}
        </Text>
      </TouchableOpacity>

      <View
        style={[
          styles.card,
          { backgroundColor: colors.card, borderColor: colors.border },
        ]}
      >
        <View style={styles.pillRow}>
          <StatusPill label={categoryLabel(product.category)} tone="blue" />
          <StatusPill
            label={inStock ? `In Stock (${stock})` : 'Out of Stock'}
            tone={inStock ? 'ok' : 'err'}
          />
        </View>

        <Text style={[styles.title, { color: colors.text }]}>{product.name}</Text>

        <View style={styles.priceRow}>
          <Text style={[styles.price, { color: colors.primary }]}>
            ₹{activePrice.toLocaleString('en-IN')}
          </Text>
          <Text style={{ fontSize: 13, color: colors.textMuted }}>
            {isWholesale ? 'Wholesale / unit' : 'MRP inclusive'}
          </Text>
          {isWholesale && (
            <Text style={[styles.mrp, { color: colors.textMuted }]}>
              ₹{Number(product.retailPrice || 0).toLocaleString('en-IN')}
            </Text>
          )}
        </View>

        <Text style={[styles.sectionTitle, { color: colors.text }]}>
          Specifications &amp; Overview
        </Text>
        <Text style={[styles.description, { color: colors.textMuted }]}>
          {product.description}
        </Text>
      </View>

      <View
        style={[
          styles.card,
          { backgroundColor: colors.card, borderColor: colors.border },
        ]}
      >
        <View style={styles.qtyRow}>
          <Text style={[styles.sectionTitle, { color: colors.text, marginTop: 0 }]}>
            Quantity
          </Text>
          <View style={styles.stepper}>
            <TouchableOpacity
              onPress={() => setQuantity((q) => Math.max(1, q - 1))}
              style={[styles.stepBtn, { borderColor: colors.inputBorder }]}
            >
              <Text style={[styles.stepBtnText, { color: colors.text }]}>−</Text>
            </TouchableOpacity>
            <Text style={[styles.qtyValue, { color: colors.text }]}>
              {quantity}
            </Text>
            <TouchableOpacity
              onPress={() =>
                setQuantity((q) => (inStock && q < stock ? q + 1 : q))
              }
              style={[styles.stepBtn, { borderColor: colors.inputBorder }]}
            >
              <Text style={[styles.stepBtnText, { color: colors.text }]}>+</Text>
            </TouchableOpacity>
          </View>
        </View>

        {isWholesale && inStock && (
          <View style={styles.bulkRow}>
            {[5, 10, 25].map((step) => (
              <TouchableOpacity
                key={step}
                onPress={() =>
                  setQuantity((q) => Math.min(stock, q + step))
                }
                style={[
                  styles.bulkChip,
                  {
                    backgroundColor: colors.surfaceMuted,
                    borderColor: colors.border,
                  },
                ]}
              >
                <Text style={{ color: colors.primary, fontWeight: '700' }}>
                  +{step} bulk
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {inCart > 0 && (
          <Text
            style={{
              color: colors.deepBlue,
              fontSize: 12.5,
              fontWeight: '600',
              marginTop: 8,
            }}
          >
            Currently in cart: {inCart} unit(s)
          </Text>
        )}

        {feedback && (
          <Text
            style={{
              color: colors.badgeOkText,
              fontSize: 13,
              fontWeight: '600',
              marginTop: 8,
            }}
          >
            {feedback}
          </Text>
        )}

        <TouchableOpacity
          disabled={!inStock}
          onPress={handleAdd}
          style={[
            styles.addBtn,
            { backgroundColor: inStock ? colors.primary : colors.inputBorder },
          ]}
        >
          <Text style={styles.addBtnText}>
            {inStock
              ? `Add to Cart • ₹${(activePrice * quantity).toLocaleString('en-IN')}`
              : 'Out of Stock'}
          </Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { padding: 16, gap: 14 },
  imageCard: {
    height: 250,
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  image: { width: '100%', height: '90%' },
  zoomHint: { fontSize: 11, color: '#64748B', marginTop: 4 },
  card: { borderRadius: 16, borderWidth: 1, padding: 18 },
  pillRow: { flexDirection: 'row', gap: 8, marginBottom: 10 },
  title: { fontSize: 20, fontWeight: '800', marginBottom: 8 },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 8,
    marginBottom: 14,
  },
  price: { fontSize: 26, fontWeight: '800' },
  mrp: { fontSize: 14, textDecorationLine: 'line-through' },
  sectionTitle: { fontSize: 14.5, fontWeight: '700', marginBottom: 6 },
  description: { fontSize: 14, lineHeight: 21 },
  qtyRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  stepBtn: {
    width: 36,
    height: 36,
    borderWidth: 1,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepBtnText: { fontSize: 18, fontWeight: '700' },
  qtyValue: { fontSize: 16, fontWeight: '800', minWidth: 24, textAlign: 'center' },
  bulkRow: { flexDirection: 'row', gap: 8, marginTop: 12, flexWrap: 'wrap' },
  bulkChip: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  addBtn: {
    marginTop: 14,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  addBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 15 },
});
