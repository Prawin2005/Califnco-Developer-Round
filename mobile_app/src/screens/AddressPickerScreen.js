import React, { useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Keyboard,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';
import { reverseGeocode, searchPlaces } from '../services/geocodingService';
import { useTheme } from '../theme/theme';

function buildLeafletHtml(initialLat, initialLng) {
  return `<!DOCTYPE html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
  <style>
    html, body, #map { height: 100%; width: 100%; margin: 0; padding: 0; }
  </style>
</head>
<body>
  <div id="map"></div>
  <script>
    var map = L.map('map', { zoomControl: false }).setView([${initialLat}, ${initialLng}], 13);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '© OpenStreetMap'
    }).addTo(map);
    var marker = L.marker([${initialLat}, ${initialLng}], { draggable: true }).addTo(map);
    function sendPos(lat, lng) {
      window.ReactNativeWebView.postMessage(JSON.stringify({ lat: lat, lng: lng }));
    }
    map.on('click', function(e) {
      marker.setLatLng(e.latlng);
      sendPos(e.latlng.lat, e.latlng.lng);
    });
    marker.on('dragend', function() {
      var pos = marker.getLatLng();
      sendPos(pos.lat, pos.lng);
    });
    window.moveMapPin = function(lat, lng) {
      marker.setLatLng([lat, lng]);
      map.setView([lat, lng], 16);
    };
    window.zoomMap = function(delta) {
      map.setZoom(map.getZoom() + delta);
    };
  </script>
</body>
</html>`;
}

export function AddressPickerScreen({ route, navigation }) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const webRef = useRef(null);
  const initialAddress = route.params?.initialAddress || '';
  const returnTo = route.params?.returnTo || 'Checkout';

  const [pin, setPin] = useState({ lat: 13.0827, lng: 80.2707 });
  const [hasPickedPin, setHasPickedPin] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [results, setResults] = useState([]);
  const [address, setAddress] = useState(initialAddress);
  const [searching, setSearching] = useState(false);
  const [resolving, setResolving] = useState(false);
  const [mapExpanded, setMapExpanded] = useState(false);
  const [statusNote, setStatusNote] = useState(null);

  const leafletHtml = useMemo(() => buildLeafletHtml(13.0827, 80.2707), []);

  async function handleSearch() {
    const q = searchQuery.trim();
    if (!q) {
      setStatusNote('Type an area, street, city, or PIN code to search.');
      return;
    }
    Keyboard.dismiss();
    setSearching(true);
    setStatusNote(null);
    try {
      const places = await searchPlaces(q);
      setResults(places);
      if (places.length === 0) {
        setStatusNote('No matches found. Try city/area name or tap directly on the map.');
      }
    } catch (err) {
      setStatusNote(`Search unavailable (${err.message}). Tap the map or type your address.`);
    } finally {
      setSearching(false);
    }
  }

  function handleSelectPlace(place) {
    Keyboard.dismiss();
    setPin({ lat: place.lat, lng: place.lng });
    setHasPickedPin(true);
    setAddress(place.displayName);
    setResults([]);
    setStatusNote(null);
    webRef.current?.injectJavaScript(
      `window.moveMapPin && window.moveMapPin(${place.lat}, ${place.lng}); true;`,
    );
  }

  async function handleMapMessage(event) {
    try {
      const { lat, lng } = JSON.parse(event.nativeEvent.data);
      setPin({ lat, lng });
      setHasPickedPin(true);
      setResolving(true);
      setResults([]);
      setStatusNote(null);
      const resolved = await reverseGeocode(lat, lng);
      setResolving(false);
      if (resolved) {
        setAddress(resolved);
      } else {
        setAddress((prev) =>
          prev.trim() ? prev : `Pinned Location (${lat.toFixed(5)}, ${lng.toFixed(5)})`,
        );
      }
    } catch {
      setResolving(false);
    }
  }

  function handleConfirm() {
    Keyboard.dismiss();
    let clean = address.trim();
    if (!clean && hasPickedPin) {
      clean = `Pinned Location (${pin.lat.toFixed(5)}, ${pin.lng.toFixed(5)})`;
    }
    if (!clean) {
      setStatusNote('Tap the map, search a place, or enter your address below.');
      return;
    }

    const selectedAddress = {
      address: clean,
      lat: pin.lat,
      lng: pin.lng,
    };

    if (returnTo === 'Service') {
      navigation.navigate('Tabs', {
        screen: 'Service',
        params: { selectedAddress },
      });
      return;
    }

    navigation.navigate({
      name: returnTo,
      params: { selectedAddress },
      merge: true,
    });
  }

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <View style={styles.searchRow}>
        <TextInput
          value={searchQuery}
          onChangeText={(txt) => {
            setSearchQuery(txt);
            if (!txt.trim()) setResults([]);
          }}
          onSubmitEditing={handleSearch}
          returnKeyType="search"
          placeholder="Search area, street, city, PIN..."
          placeholderTextColor={colors.textMuted}
          style={[
            styles.searchInput,
            {
              backgroundColor: colors.card,
              borderColor: colors.inputBorder,
              color: colors.text,
            },
          ]}
        />
        <TouchableOpacity
          onPress={handleSearch}
          disabled={searching}
          style={[styles.findBtn, { backgroundColor: colors.primary }]}
        >
          {searching ? (
            <ActivityIndicator color="#FFFFFF" size="small" />
          ) : (
            <Text style={{ color: '#FFFFFF', fontWeight: '700' }}>Find</Text>
          )}
        </TouchableOpacity>
      </View>

      <View style={styles.mapContainer}>
        <WebView
          ref={webRef}
          originWhitelist={['*']}
          source={{ html: leafletHtml }}
          onMessage={handleMapMessage}
          javaScriptEnabled
          domStorageEnabled
          style={styles.webview}
        />

        <View style={styles.coordOverlay}>
          <Text style={styles.coordText} numberOfLines={1}>
            {resolving
              ? 'Resolving address from OpenStreetMap...'
              : `Tap or drag pin (${pin.lat.toFixed(4)}, ${pin.lng.toFixed(4)})`}
          </Text>
        </View>

        <View style={styles.mapTools}>
          <TouchableOpacity
            onPress={() => webRef.current?.injectJavaScript('window.zoomMap && window.zoomMap(1); true;')}
            style={styles.mapToolBtn}
            accessibilityLabel="Zoom in"
          >
            <Text style={styles.mapToolText}>+</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => webRef.current?.injectJavaScript('window.zoomMap && window.zoomMap(-1); true;')}
            style={styles.mapToolBtn}
            accessibilityLabel="Zoom out"
          >
            <Text style={styles.mapToolText}>−</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => {
              Keyboard.dismiss();
              setMapExpanded((v) => !v);
            }}
            style={styles.mapExpandBtn}
          >
            <Text style={styles.mapExpandText}>
              {mapExpanded ? 'Show Form' : 'Full Map'}
            </Text>
          </TouchableOpacity>
        </View>

        {results.length > 0 && (
          <View
            style={[
              styles.resultsOverlay,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
          >
            <View style={[styles.resultsHeader, { borderColor: colors.border }]}>
              <Text style={{ fontSize: 12, fontWeight: '700', color: colors.textMuted }}>
                Select a location ({results.length})
              </Text>
              <TouchableOpacity onPress={() => setResults([])}>
                <Text style={{ fontSize: 12, fontWeight: '700', color: colors.primary }}>
                  Close
                </Text>
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.resultsScroll} keyboardShouldPersistTaps="handled">
              {results.map((place, idx) => (
                <TouchableOpacity
                  key={`${place.lat}-${idx}`}
                  onPress={() => handleSelectPlace(place)}
                  style={[styles.resultRow, { borderColor: colors.border }]}
                >
                  <Text style={{ color: colors.text, fontSize: 13 }}>
                    {place.displayName}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        )}
      </View>

      <View
        style={[
          styles.bottomCard,
          {
            backgroundColor: colors.card,
            borderColor: colors.border,
            paddingBottom: Math.max(14, insets.bottom + 8),
          },
        ]}
      >
        {!mapExpanded && (
          <>
            <Text style={[styles.addrLabel, { color: colors.textMuted }]}>
              Selected Address (add flat / landmark if needed)
            </Text>
            <TextInput
              value={address}
              onChangeText={(txt) => {
                setAddress(txt);
                if (statusNote) setStatusNote(null);
              }}
              multiline
              placeholder="House/Flat, Street, Landmark, City, PIN"
              placeholderTextColor={colors.textMuted}
              style={[
                styles.addrInput,
                {
                  backgroundColor: colors.surfaceMuted,
                  borderColor: colors.inputBorder,
                  color: colors.text,
                },
              ]}
            />
          </>
        )}

        {statusNote && (
          <Text style={{ color: colors.badgeErrText, fontSize: 12, fontWeight: '600' }}>
            {statusNote}
          </Text>
        )}

        <TouchableOpacity
          onPress={handleConfirm}
          style={[styles.confirmBtn, { backgroundColor: colors.primary }]}
        >
          <Text style={styles.confirmText}>
            {returnTo === 'Service'
              ? 'Use This Service Address'
              : 'Use This Delivery Address'}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  searchRow: { flexDirection: 'row', gap: 8, paddingHorizontal: 12, paddingVertical: 10 },
  searchInput: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 13.5,
  },
  findBtn: {
    borderRadius: 10,
    paddingHorizontal: 18,
    justifyContent: 'center',
  },
  mapContainer: {
    flex: 1,
    minHeight: 280,
    marginHorizontal: 12,
    borderRadius: 14,
    overflow: 'hidden',
    position: 'relative',
  },
  webview: { flex: 1 },
  coordOverlay: {
    position: 'absolute',
    top: 10,
    left: 10,
    right: 10,
    backgroundColor: 'rgba(255,255,255,0.94)',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  coordText: { fontSize: 11.5, fontWeight: '700', color: '#0F172A' },
  mapTools: {
    position: 'absolute',
    right: 10,
    bottom: 12,
    alignItems: 'flex-end',
    gap: 6,
  },
  mapToolBtn: {
    width: 36,
    height: 36,
    borderRadius: 8,
    backgroundColor: 'rgba(255,255,255,0.95)',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  mapToolText: { fontSize: 19, fontWeight: '700', color: '#0F172A' },
  mapExpandBtn: {
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 8,
    backgroundColor: 'rgba(15,23,42,0.85)',
  },
  mapExpandText: { color: '#FFFFFF', fontSize: 11.5, fontWeight: '700' },
  resultsOverlay: {
    position: 'absolute',
    top: 4,
    left: 4,
    right: 4,
    maxHeight: 220,
    borderWidth: 1,
    borderRadius: 12,
    zIndex: 25,
    elevation: 6,
  },
  resultsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderBottomWidth: 1,
  },
  resultsScroll: { maxHeight: 180 },
  resultRow: { padding: 11, borderBottomWidth: 1 },
  bottomCard: {
    borderTopWidth: 1,
    padding: 12,
    marginTop: 8,
    gap: 8,
  },
  addrLabel: { fontSize: 12, fontWeight: '600' },
  addrInput: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    minHeight: 46,
    maxHeight: 74,
    fontSize: 13.5,
  },
  confirmBtn: {
    borderRadius: 10,
    paddingVertical: 13,
    alignItems: 'center',
  },
  confirmText: { color: '#FFFFFF', fontWeight: '700', fontSize: 14 },
});
