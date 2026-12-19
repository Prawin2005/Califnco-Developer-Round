import {
  createUserWithEmailAndPassword,
  deleteUser,
  getAuth,
  onAuthStateChanged as fbOnAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut as fbSignOut,
  updateProfile,
} from '@react-native-firebase/auth';
import {
  doc,
  getDoc,
  getFirestore,
  onSnapshot,
  serverTimestamp,
  setDoc,
  updateDoc,
} from '@react-native-firebase/firestore';
import { COLLECTIONS, DEALER_STATUSES, USER_ROLES } from '../constants/schema';

export function onAuthStateChanged(callback) {
  return fbOnAuthStateChanged(getAuth(), callback);
}

export function watchUserProfile(uid, onData, onError) {
  const ref = doc(getFirestore(), COLLECTIONS.USERS, uid);
  return onSnapshot(
    ref,
    (snapshot) => {
      if (!snapshot.exists()) {
        onData(null);
        return;
      }
      onData({ uid: snapshot.id, ...snapshot.data() });
    },
    (error) => onError?.(error),
  );
}

export async function ensureCustomerProfileIfMissing(firebaseUser) {
  const ref = doc(getFirestore(), COLLECTIONS.USERS, firebaseUser.uid);
  const snap = await getDoc(ref);
  if (snap.exists()) {
    return { uid: snap.id, ...snap.data() };
  }

  const fallback = {
    uid: firebaseUser.uid,
    name:
      firebaseUser.displayName?.trim() ||
      firebaseUser.email?.split('@')[0] ||
      'Califnco User',
    email: firebaseUser.email || '',
    phone: firebaseUser.phoneNumber || '',
    role: USER_ROLES.CUSTOMER,
    dealerStatus: null,
    createdAt: serverTimestamp(),
  };
  await setDoc(ref, fallback);
  return fallback;
}

export async function signInWithEmail(email, password) {
  const credential = await signInWithEmailAndPassword(
    getAuth(),
    email.trim(),
    password,
  );
  if (credential.user) {
    await ensureCustomerProfileIfMissing(credential.user);
  }
}

export async function registerWithEmail({ name, email, phone, password, role }) {
  if (role !== USER_ROLES.CUSTOMER && role !== USER_ROLES.DEALER) {
    throw new Error('Only customer or dealer registration is permitted.');
  }

  const credential = await createUserWithEmailAndPassword(
    getAuth(),
    email.trim(),
    password,
  );
  const user = credential.user;

  try {
    await updateProfile(user, { displayName: name.trim() });
    await setDoc(doc(getFirestore(), COLLECTIONS.USERS, user.uid), {
      uid: user.uid,
      name: name.trim(),
      email: email.trim(),
      phone: phone.trim(),
      role,
      dealerStatus: role === USER_ROLES.DEALER ? DEALER_STATUSES.PENDING : null,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    await deleteUser(user).catch(() => {});
    throw err;
  }
}

export async function updateUserProfile(uid, { name, phone }) {
  const cleanName = name.trim();
  const cleanPhone = phone.trim();
  await updateDoc(doc(getFirestore(), COLLECTIONS.USERS, uid), {
    name: cleanName,
    phone: cleanPhone,
  });
  const current = getAuth().currentUser;
  if (current) {
    await updateProfile(current, { displayName: cleanName });
  }
}

export async function checkFirestoreHealth() {
  const snap = await getDoc(
    doc(getFirestore(), COLLECTIONS.SYSTEM_HEALTH, 'connection_test'),
  );
  return snap.exists() ? snap.data() : null;
}

export async function signOut() {
  return fbSignOut(getAuth());
}

export async function sendPasswordReset(email) {
  const cleanEmail = String(email || '').trim();
  if (!cleanEmail.includes('@')) {
    throw new Error('Please enter a valid email address.');
  }
  await sendPasswordResetEmail(getAuth(), cleanEmail);
}

export function friendlyFirebaseError(error) {
  const code = error?.code || '';
  if (code.includes('invalid-email')) return 'Please enter a valid email address.';
  if (code.includes('user-disabled')) return 'This account has been disabled.';
  if (
    code.includes('user-not-found') ||
    code.includes('wrong-password') ||
    code.includes('invalid-credential')
  ) {
    return 'Incorrect email or password.';
  }
  if (code.includes('email-already-in-use')) {
    return 'An account already exists for this email.';
  }
  if (code.includes('weak-password')) {
    return 'Password should be at least 6 characters.';
  }
  if (code.includes('operation-not-allowed')) {
    return 'Email/Password sign-in is not enabled in Firebase Authentication.';
  }
  if (code.includes('too-many-requests')) {
    return 'Too many attempts. Please wait a few minutes and try again.';
  }
  if (code.includes('network-request-failed')) {
    return 'Network error. Check your internet connection and try again.';
  }
  if (code.includes('permission-denied')) {
    return 'Firestore permission denied. Verify firestore.rules are published.';
  }
  return error?.message || 'An unexpected error occurred.';
}
