# Firebase Setup Guide (Task 1)

Both `mobile_app/` (Flutter Android) and `admin_panel/` (React + Vite) connect to the **same Firebase project**.

## Step 1: Create One Firebase Project

1. Go to the [Firebase Console](https://console.firebase.google.com/) and create a project (e.g. `califnco-prod` or `califnco-dev`).
2. In **Build -> Firestore Database**, click **Create database**, pick your region, and start in **Production mode** (we deploy explicit rules from `firestore.rules`).

## Step 2: Register Both Client Apps in That Same Project

### A. Web App (for `admin_panel/`)
1. In Project Settings -> **Your apps**, add a **Web** app (`califnco-admin`).
2. Copy the `firebaseConfig` values into `admin_panel/.env.local` (starting from `admin_panel/.env.example`):
   - `VITE_FIREBASE_API_KEY`
   - `VITE_FIREBASE_AUTH_DOMAIN`
   - `VITE_FIREBASE_PROJECT_ID`
   - `VITE_FIREBASE_STORAGE_BUCKET`
   - `VITE_FIREBASE_MESSAGING_SENDER_ID`
   - `VITE_FIREBASE_APP_ID`

### B. Android App (for `mobile_app/`)
1. In Project Settings -> **Your apps**, add an **Android** app with package name `com.califnco.califnco_app`.
2. Download `google-services.json` and place it at `mobile_app/android/app/google-services.json` (gitignored), **OR** copy the Android app's credentials (`apiKey`, `mobilesdk_app_id` -> `FIREBASE_APP_ID`, `project_number` -> `FIREBASE_MESSAGING_SENDER_ID`, `project_id`, `storage_bucket`) into `mobile_app/.env.json` (starting from `mobile_app/.env.json.example`).

## Step 3: Deploy Firestore Rules & Create the Test Document

1. Apply `califnco/firestore.rules` in **Firestore Database -> Rules** (or via `firebase deploy --only firestore:rules`).
   - For Task 1, only `system_health/connection_test` is readable; all other documents are denied by default.
2. In **Firestore Database -> Data**, create:
   - Collection: `system_health`
   - Document ID: `connection_test`
   - Fields:
     - `status` (string): `"ok"`
     - `message` (string): `"Califnco Firestore connectivity verified"`
     - `task` (string): `"task-1"`

## Step 4: Verify Both Clients

1. Start `admin_panel` (`npm run dev`) -> confirm status badge turns green (`Connected & Read OK`) and shows the `system_health/connection_test` JSON and matching `Project ID`.
2. Launch `mobile_app` on Android -> confirm status badge turns green (`Connected & Read OK`) and shows the exact same `Project ID` and document payload.

## Step 5: Seed the 55 Water-Purifier Products (Phase B)

1. Ensure **Authentication -> Sign-in method -> Email/Password** is enabled and `firestore.rules` is published.
2. Create an admin user in Firebase Authentication (or sign up in the app), then in Firestore Console -> `users/{uid}`, set `role` to `"admin"` and `dealerStatus` to `null`.
3. From `califnco/`, run:
   ```powershell
   node --env-file=admin_panel/.env.local scripts/seed_products.mjs <admin-email> <admin-password>
   ```
   This seeds all 55 products from `scripts/products_catalog.json` into Firestore `products/`.

