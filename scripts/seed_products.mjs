import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { initializeApp } from 'firebase/app';
import { getAuth, signInWithEmailAndPassword } from 'firebase/auth';
import { doc, getFirestore, serverTimestamp, setDoc } from 'firebase/firestore';

const __dirname = dirname(fileURLToPath(import.meta.url));
const catalogPath = resolve(__dirname, 'products_catalog.json');
const products = JSON.parse(readFileSync(catalogPath, 'utf8'));

const adminEmail = process.env.SEED_ADMIN_EMAIL || process.argv[2];
const adminPassword = process.env.SEED_ADMIN_PASSWORD || process.argv[3];

if (!adminEmail || !adminPassword) {
  console.error(
    'Usage: SEED_ADMIN_EMAIL=... SEED_ADMIN_PASSWORD=... node --env-file=admin_panel/.env.local scripts/seed_products.mjs',
  );
  process.exit(1);
}

const app = initializeApp({
  apiKey: process.env.VITE_FIREBASE_API_KEY,
  authDomain: process.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: process.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.VITE_FIREBASE_APP_ID,
});

const auth = getAuth(app);
const db = getFirestore(app);

await signInWithEmailAndPassword(auth, adminEmail, adminPassword);
console.log(`Signed in as ${adminEmail}. Seeding ${products.length} products into ${process.env.VITE_FIREBASE_PROJECT_ID}...`);

let count = 0;
for (const product of products) {
  const { id, ...fields } = product;
  await setDoc(
    doc(db, 'products', id),
    {
      ...fields,
      createdAt: serverTimestamp(),
    },
    { merge: true },
  );
  count += 1;
}

console.log(`Successfully seeded ${count} products into Firestore collection "products".`);
process.exit(0);
