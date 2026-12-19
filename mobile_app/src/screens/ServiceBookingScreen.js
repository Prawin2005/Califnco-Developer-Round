import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  submitServiceRequest,
  watchUserServiceRequests,
} from '../services/serviceRequestService';
import { KeyboardAwareScroll, StatusPill } from '../components/CommonUi';
import { useTheme } from '../theme/theme';

function defaultTomorrowDate() {
  const d = new Date(Date.now() + 86400000);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(
    2,
    '0',
  )}-${String(d.getDate()).padStart(2, '0')}`;
}

export function ServiceBookingScreen({ user, route, navigation }) {
  const { colors } = useTheme();
  const productRef = useRef(null);
  const addressRef = useRef(null);
  const issueRef = useRef(null);
  const [phone, setPhone] = useState(user.phone || '');
  const [productName, setProductName] = useState('Califnco RO Purifier');
  const [address, setAddress] = useState('');
  const [preferredDate, setPreferredDate] = useState(defaultTomorrowDate);
  const [issue, setIssue] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [isError, setIsError] = useState(false);
  const [requests, setRequests] = useState([]);
  const [loadingList, setLoadingList] = useState(true);

  useEffect(() => {
    const selected = route.params?.selectedAddress;
    if (selected?.address) {
      setAddress(selected.address);
    }
  }, [route.params?.selectedAddress]);

  useEffect(() => {
    const unsub = watchUserServiceRequests(
      user.uid,
      (rows) => {
        setRequests(rows);
        setLoadingList(false);
      },
      () => setLoadingList(false),
    );
    return () => unsub();
  }, [user.uid]);

  async function handleSubmit() {
    setFeedback(null);
    setIsError(false);
    if (phone.replace(/\D/g, '').length < 10) {
      setFeedback('Enter a valid 10+ digit phone number.');
      setIsError(true);
      return;
    }
    if (!productName.trim() || address.trim().length < 6 || !issue.trim()) {
      setFeedback('Please fill product name, address, and issue description.');
      setIsError(true);
      return;
    }

    setSubmitting(true);
    try {
      await submitServiceRequest({
        user,
        phone,
        address,
        productName,
        issue,
        preferredDate,
      });
      setIssue('');
      setFeedback('Service request booked and synced to Firestore.');
      setIsError(false);
    } catch (err) {
      setFeedback(err?.message || 'Failed to submit service request.');
      setIsError(true);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <KeyboardAwareScroll
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{ padding: 16, gap: 14 }}
    >
      <View
        style={[
          styles.card,
          { backgroundColor: colors.card, borderColor: colors.border },
        ]}
      >
        <Text style={[styles.title, { color: colors.text }]}>
          Book Purifier Service / Installation
        </Text>
        <Text style={{ color: colors.textMuted, fontSize: 13, marginBottom: 12 }}>
          Schedule filter replacement, TDS check, or installation support.
        </Text>

        <Text style={[styles.label, { color: colors.text }]}>Contact Phone</Text>
        <TextInput
          value={phone}
          onChangeText={setPhone}
          keyboardType="phone-pad"
          editable={!submitting}
          returnKeyType="next"
          submitBehavior="submit"
          onSubmitEditing={() => productRef.current?.focus()}
          style={[
            styles.input,
            {
              backgroundColor: colors.surfaceMuted,
              borderColor: colors.inputBorder,
              color: colors.text,
            },
          ]}
        />

        <Text style={[styles.label, { color: colors.text }]}>
          Purifier / Product Name
        </Text>
        <TextInput
          ref={productRef}
          value={productName}
          onChangeText={setProductName}
          editable={!submitting}
          returnKeyType="next"
          submitBehavior="submit"
          onSubmitEditing={() => addressRef.current?.focus()}
          style={[
            styles.input,
            {
              backgroundColor: colors.surfaceMuted,
              borderColor: colors.inputBorder,
              color: colors.text,
            },
          ]}
        />

        <View style={styles.rowBetween}>
          <Text style={[styles.label, { color: colors.text }]}>
            Service Address
          </Text>
          <TouchableOpacity
            onPress={() =>
              navigation.navigate('AddressPicker', {
                initialAddress: address,
                returnTo: 'Service',
              })
            }
          >
            <Text style={{ color: colors.primary, fontWeight: '700', fontSize: 12.5 }}>
              🗺️ Pick on Map
            </Text>
          </TouchableOpacity>
        </View>
        <TextInput
          ref={addressRef}
          value={address}
          onChangeText={setAddress}
          multiline
          editable={!submitting}
          placeholder="Enter service address"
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

        <Text style={[styles.label, { color: colors.text }]}>
          Preferred Date (YYYY-MM-DD)
        </Text>
        <TextInput
          value={preferredDate}
          onChangeText={setPreferredDate}
          editable={!submitting}
          returnKeyType="next"
          submitBehavior="submit"
          onSubmitEditing={() => issueRef.current?.focus()}
          style={[
            styles.input,
            {
              backgroundColor: colors.surfaceMuted,
              borderColor: colors.inputBorder,
              color: colors.text,
            },
          ]}
        />

        <Text style={[styles.label, { color: colors.text }]}>
          Describe Issue or Request
        </Text>
        <TextInput
          ref={issueRef}
          value={issue}
          onChangeText={setIssue}
          multiline
          editable={!submitting}
          placeholder="e.g. Low water flow, annual sediment/carbon change"
          placeholderTextColor={colors.textMuted}
          style={[
            styles.input,
            {
              minHeight: 74,
              backgroundColor: colors.surfaceMuted,
              borderColor: colors.inputBorder,
              color: colors.text,
            },
          ]}
        />

        {feedback && (
          <Text
            style={{
              marginTop: 10,
              fontSize: 13,
              fontWeight: '600',
              color: isError ? colors.badgeErrText : colors.badgeOkText,
            }}
          >
            {feedback}
          </Text>
        )}

        <TouchableOpacity
          disabled={submitting}
          onPress={handleSubmit}
          style={[styles.primaryBtn, { backgroundColor: colors.primary }]}
        >
          {submitting ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.primaryBtnText}>Submit Service Request</Text>
          )}
        </TouchableOpacity>
      </View>

      <Text style={[styles.sectionTitle, { color: colors.text }]}>
        My Service Requests ({requests.length})
      </Text>

      {loadingList ? (
        <ActivityIndicator color={colors.primary} />
      ) : requests.length === 0 ? (
        <View
          style={[
            styles.card,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          <Text style={{ color: colors.textMuted }}>
            No service requests submitted yet.
          </Text>
        </View>
      ) : (
        requests.map((req) => (
          <View
            key={req.requestId || req.id}
            style={[
              styles.card,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
          >
            <View style={styles.rowBetween}>
              <Text style={{ color: colors.text, fontWeight: '700', flex: 1 }}>
                {req.productName}
              </Text>
              <StatusPill
                label={String(req.status || 'pending').toUpperCase()}
                tone={req.status === 'completed' ? 'ok' : 'blue'}
              />
            </View>
            <Text style={{ color: colors.textMuted, fontSize: 13, marginTop: 6 }}>
              {req.issue}
            </Text>
            <Text style={{ color: colors.textMuted, fontSize: 12, marginTop: 4 }}>
              Preferred: {req.preferredDate} • {req.requestId}
            </Text>
          </View>
        ))
      )}
    </KeyboardAwareScroll>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: 16, padding: 16 },
  title: { fontSize: 17, fontWeight: '800', marginBottom: 4 },
  sectionTitle: { fontSize: 16, fontWeight: '700' },
  label: { fontSize: 13, fontWeight: '600', marginTop: 10, marginBottom: 5 },
  input: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  primaryBtn: {
    marginTop: 14,
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
  },
  primaryBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 14.5 },
});
