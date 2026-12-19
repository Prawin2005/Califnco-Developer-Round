import React, { useEffect, useMemo, useState } from 'react';
import {
  FlatList,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  PRODUCT_CATEGORIES,
  canAccessWholesalePricing,
} from '../constants/schema';
import { resolveProductImageSource } from '../assets/productImages';
import { useCart } from '../services/cartService';
import {
  categoryLabel,
  priceForUser,
  watchActiveProducts,
} from '../services/productService';
import { CenteredState, StatusPill } from '../components/CommonUi';
import { useTheme } from '../theme/theme';

const CATEGORY_LABELS = {
  all: 'All',
  purifier: 'Purifiers',
  dispenser: 'Dispensers',
  pump: 'Pumps',
  filter: 'Filters',
  spare: 'Spares',
};

function scoreProductMatch(product, rawQuery, tokens) {
  const name = String(product.name || '').toLowerCase();
  const desc = String(product.description || '').toLowerCase();
  const cat = String(product.category || '').toLowerCase();
  const catWord = categoryLabel(product.category).toLowerCase();
  const haystack = `${name} ${cat} ${catWord} ${desc}`;

  for (const token of tokens) {
    if (!haystack.includes(token)) {
      return -1;
    }
  }

  let score = 0;
  if (name === rawQuery) score += 200;
  else if (name.startsWith(rawQuery)) score += 140;
  else if (name.includes(rawQuery)) score += 110;

  if (cat === rawQuery || catWord === rawQuery) score += 90;

  for (const token of tokens) {
    if (name.includes(token)) score += 45;
    if (cat.includes(token) || catWord.includes(token)) score += 30;
    if (desc.includes(token)) score += 10;
  }

  return score;
}

export function CatalogScreen({ user, navigation }) {
  const { colors } = useTheme();
  const cart = useCart();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [search, setSearch] = useState('');
  const [toast, setToast] = useState(null);

  const isWholesale = canAccessWholesalePricing(user);

  useEffect(() => {
    setLoading(true);
    const unsub = watchActiveProducts(
      (items) => {
        setProducts(items);
        setLoading(false);
        setError(null);
      },
      (err) => {
        setError(err?.message || 'Could not load products from Firestore.');
        setLoading(false);
      },
    );
    return () => unsub();
  }, []);

  const searchMatched = useMemo(() => {
    const raw = search.trim().toLowerCase();
    if (!raw) return products;
    const tokens = raw.split(/\s+/).filter(Boolean);

    return products
      .map((product) => ({
        product,
        score: scoreProductMatch(product, raw, tokens),
      }))
      .filter((entry) => entry.score >= 0)
      .sort((a, b) => {
        if (b.score !== a.score) return b.score - a.score;
        return String(a.product.name || '').localeCompare(
          String(b.product.name || ''),
        );
      })
      .map((entry) => entry.product);
  }, [products, search]);

  const filtered = useMemo(() => {
    if (selectedCategory === 'all') return searchMatched;
    return searchMatched.filter((p) => p.category === selectedCategory);
  }, [searchMatched, selectedCategory]);

  function handleQuickAdd(product) {
    const err = cart.addProduct(product, 1);
    if (err) {
      setToast(err);
      setTimeout(() => setToast(null), 2200);
      return;
    }
    navigation.navigate(isWholesale ? 'BulkOrder' : 'Cart');
  }

  if (loading) {
    return (
      <CenteredState
        loading
        title="Loading Catalogue..."
        subtitle="Fetching Califnco products from Firestore"
      />
    );
  }

  if (error) {
    return <CenteredState title="Could Not Load Products" subtitle={error} />;
  }

  if (products.length === 0) {
    return (
      <CenteredState
        title="Product Catalogue Empty"
        subtitle='No active products found in Firestore collection "products". Seed the 55 catalog products from the Admin Panel or seed_products.mjs.'
      />
    );
  }

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      {toast && (
        <View style={[styles.toast, { backgroundColor: colors.deepBlue }]}>
          <Text style={styles.toastText} numberOfLines={1}>
            {toast}
          </Text>
        </View>
      )}

      <View
        style={[
          styles.stickyControls,
          { backgroundColor: colors.background, borderColor: colors.border },
        ]}
      >
        <View
          style={[
            styles.searchWrap,
            {
              backgroundColor: colors.card,
              borderColor: colors.inputBorder,
            },
          ]}
        >
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Search purifiers, pumps, RO membrane, TDS..."
            placeholderTextColor={colors.textMuted}
            returnKeyType="search"
            autoCorrect={false}
            style={[styles.searchInput, { color: colors.text }]}
          />
          {search.length > 0 && (
            <TouchableOpacity
              onPress={() => setSearch('')}
              style={styles.clearBtn}
              accessibilityLabel="Clear search"
            >
              <Text style={{ color: colors.textMuted, fontWeight: '700', fontSize: 14 }}>
                ✕
              </Text>
            </TouchableOpacity>
          )}
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          style={styles.chipsScroll}
        >
          {['all', ...PRODUCT_CATEGORIES].map((cat) => {
            const count =
              cat === 'all'
                ? searchMatched.length
                : searchMatched.filter((p) => p.category === cat).length;
            const active = selectedCategory === cat;
            return (
              <TouchableOpacity
                key={cat}
                onPress={() => setSelectedCategory(cat)}
                style={[
                  styles.chip,
                  {
                    backgroundColor: active ? colors.primary : colors.card,
                    borderColor: active ? colors.primary : colors.border,
                  },
                ]}
              >
                <Text
                  style={{
                    color: active ? '#FFFFFF' : colors.text,
                    fontWeight: '700',
                    fontSize: 12.5,
                  }}
                >
                  {CATEGORY_LABELS[cat]} ({count})
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        numColumns={2}
        keyboardShouldPersistTaps="handled"
        columnWrapperStyle={styles.row}
        contentContainerStyle={styles.listContent}
        ListHeaderComponent={
          search.trim().length > 0 ? (
            <Text style={[styles.searchSummary, { color: colors.textMuted }]}>
              Showing {filtered.length} relevant product(s)
              {selectedCategory !== 'all'
                ? ` in ${CATEGORY_LABELS[selectedCategory]}`
                : ''}
            </Text>
          ) : (
            <View style={[styles.hero, { backgroundColor: colors.primary }]}>
              <View style={styles.heroTop}>
                <Text style={styles.heroEyebrow}>
                  {isWholesale
                    ? 'APPROVED DEALER CATALOGUE'
                    : 'CALIFNCO WATER SOLUTIONS'}
                </Text>
                <StatusPill
                  label={isWholesale ? 'Wholesale Active' : 'Retail Store'}
                  tone={isWholesale ? 'ok' : 'blue'}
                />
              </View>
              <Text style={styles.heroTitle}>
                {isWholesale
                  ? 'Wholesale Bulk Catalogue'
                  : 'Pure Water for Every Home'}
              </Text>
              <Text style={styles.heroSub}>
                {isWholesale
                  ? `Showing ${products.length} live products with approved dealer wholesale pricing.`
                  : `Browse ${products.length} purifiers, dispensers, pumps, filters & genuine spares.`}
              </Text>
            </View>
          )
        }
        ListEmptyComponent={
          <View style={styles.emptyBox}>
            <Text style={{ color: colors.textMuted, fontSize: 14, textAlign: 'center' }}>
              No matching products found
              {selectedCategory !== 'all'
                ? ` in ${CATEGORY_LABELS[selectedCategory]}`
                : ''}.
            </Text>
            {selectedCategory !== 'all' && searchMatched.length > 0 && (
              <TouchableOpacity
                onPress={() => setSelectedCategory('all')}
                style={[styles.resetFilterBtn, { backgroundColor: colors.primary }]}
              >
                <Text style={styles.resetFilterText}>
                  Show {searchMatched.length} match(es) in All Categories
                </Text>
              </TouchableOpacity>
            )}
          </View>
        }
        renderItem={({ item }) => {
          const price = priceForUser(item, user);
          const inStock = item.isActive && Number(item.stock || 0) > 0;
          const inCartQty = cart.quantityOf(item.id);
          return (
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() =>
                navigation.navigate('ProductDetails', { product: item })
              }
              style={[
                styles.card,
                { backgroundColor: colors.card, borderColor: colors.border },
              ]}
            >
              <View style={styles.imageBox}>
                <Image
                  source={resolveProductImageSource(item.imageUrl)}
                  style={styles.productImage}
                  resizeMode="contain"
                />
              </View>
              <Text
                numberOfLines={2}
                style={[styles.productName, { color: colors.text }]}
              >
                {item.name}
              </Text>
              <Text
                numberOfLines={2}
                style={[styles.productDesc, { color: colors.textMuted }]}
              >
                {item.description}
              </Text>
              <View style={styles.cardFooter}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.priceText, { color: colors.primary }]}>
                    ₹{price.toLocaleString('en-IN')}
                  </Text>
                  {isWholesale ? (
                    <Text style={[styles.mrpText, { color: colors.textMuted }]}>
                      MRP ₹{Number(item.retailPrice || 0).toLocaleString('en-IN')}
                    </Text>
                  ) : (
                    <Text
                      style={{
                        fontSize: 11,
                        fontWeight: '600',
                        color: inStock
                          ? colors.badgeOkText
                          : colors.badgeErrText,
                      }}
                    >
                      {inStock ? 'In Stock' : 'Out of Stock'}
                    </Text>
                  )}
                </View>
                <TouchableOpacity
                  disabled={!inStock}
                  onPress={() => handleQuickAdd(item)}
                  style={[
                    styles.addBtn,
                    {
                      backgroundColor: inStock
                        ? colors.primary
                        : colors.inputBorder,
                    },
                  ]}
                >
                  <Text style={styles.addBtnText}>
                    {inCartQty > 0 ? `(${inCartQty})` : '+ Add'}
                  </Text>
                </TouchableOpacity>
              </View>
            </TouchableOpacity>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  toast: {
    position: 'absolute',
    bottom: 14,
    left: 16,
    right: 16,
    zIndex: 20,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
  },
  toastText: { color: '#FFFFFF', fontWeight: '600', fontSize: 13 },
  stickyControls: {
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 8,
    borderBottomWidth: 1,
  },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 12,
    paddingLeft: 14,
    paddingRight: 6,
    marginBottom: 8,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 9,
    fontSize: 14,
  },
  clearBtn: {
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  listContent: { padding: 14, paddingBottom: 24 },
  searchSummary: {
    fontSize: 12.5,
    fontWeight: '600',
    marginBottom: 10,
  },
  hero: { borderRadius: 16, padding: 18, marginBottom: 12 },
  heroTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  heroEyebrow: {
    color: '#BAE6FD',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  heroTitle: { color: '#FFFFFF', fontSize: 20, fontWeight: '800' },
  heroSub: { color: '#E0F2FE', fontSize: 13, marginTop: 4, lineHeight: 18 },
  chipsScroll: { marginBottom: 2 },
  chip: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 13,
    paddingVertical: 7,
    marginRight: 8,
  },
  row: { justifyContent: 'space-between', marginBottom: 12 },
  card: {
    width: '48.5%',
    borderWidth: 1,
    borderRadius: 14,
    padding: 10,
  },
  imageBox: {
    height: 116,
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    padding: 6,
    marginBottom: 8,
  },
  productImage: { width: '100%', height: '100%' },
  productName: { fontSize: 13.5, fontWeight: '700', lineHeight: 17, minHeight: 34 },
  productDesc: { fontSize: 11.5, lineHeight: 15, marginTop: 4, minHeight: 30 },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    marginTop: 8,
    gap: 6,
  },
  priceText: { fontSize: 15.5, fontWeight: '800' },
  mrpText: { fontSize: 10.5, textDecorationLine: 'line-through' },
  addBtn: {
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 8,
  },
  addBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 12 },
  emptyBox: { padding: 32, alignItems: 'center', gap: 12 },
  resetFilterBtn: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
  },
  resetFilterText: { color: '#FFFFFF', fontWeight: '700', fontSize: 13 },
});
