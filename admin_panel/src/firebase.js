import { initializeApp, getApps } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { doc, getDoc, getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY?.trim() || '',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN?.trim() || '',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID?.trim() || '',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET?.trim() || '',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID?.trim() || '',
  appId: import.meta.env.VITE_FIREBASE_APP_ID?.trim() || '',
};

const REQUIRED_KEYS = ['apiKey', 'authDomain', 'projectId', 'appId'];

export const missingFirebaseKeys = REQUIRED_KEYS.filter((key) => !firebaseConfig[key]);
export const isFirebaseConfigured = missingFirebaseKeys.length === 0;
export const configuredProjectId = firebaseConfig.projectId || null;

let appInstance = null;
let authInstance = null;
let firestoreInstance = null;

export function getFirebaseApp() {
  if (!isFirebaseConfigured) return null;
  if (!appInstance) {
    appInstance = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
  }
  return appInstance;
}

export function getAuthClient() {
  const app = getFirebaseApp();
  if (!app) return null;
  if (!authInstance) {
    authInstance = getAuth(app);
  }
  return authInstance;
}

export function getDb() {
  const app = getFirebaseApp();
  if (!app) return null;
  if (!firestoreInstance) {
    firestoreInstance = getFirestore(app);
  }
  return firestoreInstance;
}

export async function testFirestoreConnection() {
  const db = getDb();
  if (!db) {
    return {
      status: 'unconfigured',
      projectId: null,
      message: `Missing environment variables: ${missingFirebaseKeys.join(', ')}`,
    };
  }

  const ref = doc(db, 'system_health', 'connection_test');
  const snapshot = await getDoc(ref);

  if (!snapshot.exists()) {
    return {
      status: 'connected_missing_doc',
      projectId: firebaseConfig.projectId,
      docPath: 'system_health/connection_test',
      message:
        'Connected to Firestore, but document system_health/connection_test does not exist yet.',
      data: null,
    };
  }

  return {
    status: 'connected',
    projectId: firebaseConfig.projectId,
    docPath: 'system_health/connection_test',
    message: 'Successfully read system_health/connection_test from Firestore.',
    data: snapshot.data(),
  };
}
