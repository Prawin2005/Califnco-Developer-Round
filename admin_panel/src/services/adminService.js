import {
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
} from 'firebase/auth';
import {
  addDoc,
  collection,
  doc,
  getDoc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { COLLECTIONS, USER_ROLES } from '../constants/schema';
import { getAuthClient, getDb } from '../firebase';
import { dispatchExternalNotifications } from './externalNotify';

export async function signInAdmin(email, password) {
  const auth = getAuthClient();
  const db = getDb();
  if (!auth || !db) {
    throw new Error('Firebase is not configured.');
  }

  const credential = await signInWithEmailAndPassword(auth, email.trim(), password);
  const userDoc = await getDoc(doc(db, COLLECTIONS.USERS, credential.user.uid));
  const profile = userDoc.exists() ? userDoc.data() : null;

  if (!profile || profile.role !== USER_ROLES.ADMIN) {
    await signOut(auth);
    throw new Error(
      'Access denied: your account does not have role="admin" in Firestore users/{uid}.',
    );
  }

  return { user: credential.user, profile };
}

export function subscribeAdminAuth(onState) {
  const auth = getAuthClient();
  const db = getDb();
  if (!auth || !db) {
    onState({ status: 'unconfigured', user: null, profile: null, error: null });
    return () => {};
  }

  return onAuthStateChanged(auth, async (user) => {
    if (!user) {
      onState({ status: 'signed_out', user: null, profile: null, error: null });
      return;
    }

    try {
      const snap = await getDoc(doc(db, COLLECTIONS.USERS, user.uid));
      const profile = snap.exists() ? snap.data() : null;
      if (!profile || profile.role !== USER_ROLES.ADMIN) {
        onState({
          status: 'unauthorized',
          user,
          profile,
          error: `Signed in as ${user.email}, but users/${user.uid}.role is "${profile?.role ?? 'missing'}" (expected "admin").`,
        });
        return;
      }
      onState({ status: 'ready', user, profile, error: null });
    } catch (err) {
      onState({
        status: 'error',
        user,
        profile: null,
        error: err?.message || 'Failed to verify admin role.',
      });
    }
  });
}

export async function signOutAdmin() {
  const auth = getAuthClient();
  if (auth) {
    await signOut(auth);
  }
}

export async function sendAdminPasswordReset(email) {
  const auth = getAuthClient();
  if (!auth) {
    throw new Error('Firebase is not configured.');
  }
  const cleanEmail = String(email || '').trim();
  if (!cleanEmail.includes('@')) {
    throw new Error('Please enter a valid admin email address.');
  }
  try {
    await sendPasswordResetEmail(auth, cleanEmail);
  } catch (err) {
    const code = err?.code || '';
    if (code.includes('invalid-email')) {
      throw new Error('Please enter a valid email address.');
    }
    if (code.includes('too-many-requests')) {
      throw new Error('Too many reset attempts. Please wait a few minutes and try again.');
    }
    throw new Error(err?.message || 'Failed to send password reset email.');
  }
}

function toTimestampMs(val) {
  if (!val) return 0;
  if (typeof val.toMillis === 'function') return val.toMillis();
  if (val instanceof Date) return val.getTime();
  return 0;
}

export function subscribeCollection(collectionName, onData, onError) {
  const db = getDb();
  if (!db) return () => {};

  return onSnapshot(
    collection(db, collectionName),
    (snapshot) => {
      const rows = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
      rows.sort((a, b) => toTimestampMs(b.createdAt) - toTimestampMs(a.createdAt));
      onData(rows);
    },
    (error) => {
      onError?.(error?.message || `Failed to read ${collectionName}.`);
    },
  );
}

async function createNotification({ userId, title, body, type }) {
  const db = getDb();
  if (!db || !userId) return;
  await addDoc(collection(db, COLLECTIONS.NOTIFICATIONS), {
    userId,
    title,
    body,
    type,
    isRead: false,
    createdAt: serverTimestamp(),
  });

  try {
    const authUser = getAuthClient()?.currentUser;
    const idToken = authUser ? await authUser.getIdToken() : '';
    const userSnap = await getDoc(doc(db, COLLECTIONS.USERS, userId));
    const profile = userSnap.exists() ? userSnap.data() : null;
    if (profile && idToken) {
      await dispatchExternalNotifications({
        idToken,
        toEmail: profile.email || '',
        recipientName: profile.name || '',
        subject: title,
        message: body,
      });
    }
  } catch {
    // Email notifications are optional and must not block Firestore updates
  }
}

export async function updateOrderStatus(orderId, orderStatus, customerId) {
  const db = getDb();
  if (!db) throw new Error('Firestore not initialized.');
  await updateDoc(doc(db, COLLECTIONS.ORDERS, orderId), { orderStatus });
  await createNotification({
    userId: customerId,
    title: `Order ${orderId} updated`,
    body: `Your order status is now "${orderStatus}".`,
    type: 'order_status',
  });
}

export async function updateDealerStatus(uid, dealerStatus) {
  const db = getDb();
  if (!db) throw new Error('Firestore not initialized.');
  await updateDoc(doc(db, COLLECTIONS.USERS, uid), { dealerStatus });
  await createNotification({
    userId: uid,
    title: `Dealer application ${dealerStatus}`,
    body:
      dealerStatus === 'approved'
        ? 'Your Califnco dealer account is approved. Wholesale pricing is now unlocked!'
        : `Your dealer application status was updated to "${dealerStatus}".`,
    type: 'dealer_status',
  });
}

export async function updateServiceRequestStatus(requestId, status, customerId) {
  const db = getDb();
  if (!db) throw new Error('Firestore not initialized.');
  await updateDoc(doc(db, COLLECTIONS.SERVICE_REQUESTS, requestId), { status });
  await createNotification({
    userId: customerId,
    title: `Service request ${requestId} updated`,
    body: `Your service request status is now "${status}".`,
    type: 'service_status',
  });
}

export async function toggleProductActive(productId, isActive) {
  const db = getDb();
  if (!db) throw new Error('Firestore not initialized.');
  await updateDoc(doc(db, COLLECTIONS.PRODUCTS, productId), { isActive });
}

export async function addProduct(product) {
  const db = getDb();
  if (!db) throw new Error('Firestore not initialized.');
  const id = product.id?.trim() || `calif-custom-${Date.now()}`;
  await setDoc(doc(db, COLLECTIONS.PRODUCTS, id), {
    name: product.name.trim(),
    description: product.description.trim(),
    category: product.category,
    imageUrl: product.imageUrl.trim(),
    retailPrice: Number(product.retailPrice),
    wholesalePrice: Number(product.wholesalePrice),
    stock: Number(product.stock),
    isActive: true,
    createdAt: serverTimestamp(),
  });
  return id;
}

export async function seedCatalogProducts(catalog) {
  const db = getDb();
  if (!db) throw new Error('Firestore not initialized.');

  let count = 0;
  for (const item of catalog) {
    const { id, ...fields } = item;
    await setDoc(
      doc(db, COLLECTIONS.PRODUCTS, id),
      {
        ...fields,
        createdAt: serverTimestamp(),
      },
      { merge: true },
    );
    count += 1;
  }
  return count;
}
