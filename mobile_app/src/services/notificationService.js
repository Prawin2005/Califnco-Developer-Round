import { getAuth } from '@react-native-firebase/auth';
import {
  collection,
  doc,
  getFirestore,
  onSnapshot,
  query,
  updateDoc,
  where,
} from '@react-native-firebase/firestore';
import localEnv from '../config/localEnv';
import { COLLECTIONS } from '../constants/schema';

export function watchUserNotifications(uid, onData) {
  const q = query(
    collection(getFirestore(), COLLECTIONS.NOTIFICATIONS),
    where('userId', '==', uid),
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
    () => onData([]),
  );
}

export async function markNotificationRead(id) {
  await updateDoc(doc(getFirestore(), COLLECTIONS.NOTIFICATIONS, id), {
    isRead: true,
  });
}

/**
 * Best-effort dispatch of Resend email via the deployed Vercel /api/notify endpoint.
 * Never throws so order and service placement always succeed.
 */
export async function sendExternalNotification({ user, subject, message }) {
  const toEmail = String(user?.email || '').trim();
  const recipientName = String(user?.name || '').trim();
  const baseUrl = String(localEnv?.ADMIN_API_BASE_URL || '')
    .trim()
    .replace(/\/+$/, '');

  if (!baseUrl || !toEmail || !toEmail.includes('@')) return;

  try {
    const currentUser = getAuth()?.currentUser;
    const idToken = currentUser ? await currentUser.getIdToken() : '';
    if (!idToken) return;

    await fetch(`${baseUrl}/api/notify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        idToken,
        toEmail,
        recipientName,
        subject,
        message,
      }),
    });
  } catch {
    // Email notifications must never block core order or service placement
  }
}
