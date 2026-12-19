import {
  collection,
  doc,
  getFirestore,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  where,
} from '@react-native-firebase/firestore';
import { COLLECTIONS } from '../constants/schema';
import { sendExternalNotification } from './notificationService';

export function generateRequestId() {
  const ts = Date.now();
  const suffix = Math.floor(1000 + Math.random() * 9000);
  return `SRV-${ts}-${suffix}`;
}

export async function submitServiceRequest({
  user,
  phone,
  address,
  productId = 'custom',
  productName,
  issue,
  preferredDate,
}) {
  const requestId = generateRequestId();
  await setDoc(
    doc(getFirestore(), COLLECTIONS.SERVICE_REQUESTS, requestId),
    {
      requestId,
      customerId: user.uid,
      customerName: user.name,
      phone: phone.trim(),
      address: address.trim(),
      productId: productId.trim(),
      productName: productName.trim(),
      issue: issue.trim(),
      preferredDate: preferredDate.trim(),
      status: 'pending',
      createdAt: serverTimestamp(),
    },
  );

  sendExternalNotification({
    user,
    subject: `Service Request Submitted: ${requestId}`,
    message: `We received your service request ${requestId} for ${productName.trim()} (preferred date: ${preferredDate.trim()}).`,
  });

  return requestId;
}

export function watchUserServiceRequests(uid, onData, onError) {
  const q = query(
    collection(getFirestore(), COLLECTIONS.SERVICE_REQUESTS),
    where('customerId', '==', uid),
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const rows = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
      rows.sort((a, b) => {
        const at = a.createdAt?.toMillis ? a.createdAt.toMillis() : 0;
        const bt = b.createdAt?.toMillis ? b.createdAt.toMillis() : 0;
        return bt - at;
      });
      onData(rows);
    },
    (err) => onError?.(err),
  );
}
