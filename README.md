# Califnco — Water Purifier E-Commerce, Admin Panel & Automation

Monorepo for the Califnco Round 1 system connected to Firebase project `round-1-c3bc6`:

- `mobile_app/` — React Native CLI Android customer & dealer app (`com.califnco.califnco_app`)
- `admin_panel/` — React + Vite real-time admin dashboard (Vercel-ready)
- `automation/` — n8n daily Instagram AI posting workflow & Google Sheet template
- `scripts/` — 55-product catalog (`products_catalog.json`) & Firestore seeding script (`seed_products.mjs`)
- `documentation/` — Setup, Firestore schema, testing checklist, demo script, and known limitations

## Prerequisites

- **Node.js**: `v22+` and `npm`
- **Android SDK & Emulator / Device**: Java 17 (`Android Studio\jbr`) and `adb`

## 1. Run the Admin Panel (`admin_panel/`)

```powershell
cd "c:\Users\sukun\Desktop\Round !\califnco\admin_panel"
Copy-Item .env.example .env.local   # Fill in VITE_FIREBASE_* values
npm install
npm run dev
```

To deploy `admin_panel/` to Vercel:
1. Set Root Directory to `califnco/admin_panel` (or deploy from `admin_panel/`).
2. Add all `VITE_FIREBASE_*` environment variables in Vercel Project Settings.
3. Deploy and test the live Vercel URL.

## 2. Run the React Native Android App (`mobile_app/`)

1. Place `google-services.json` (package `com.califnco.califnco_app`) at `mobile_app/android/app/google-services.json` (gitignored).
2. *(Optional for Razorpay Test Mode)*: Copy `.env.json.example` to `.env.json` and set `"RAZORPAY_KEY_ID": "rzp_test_..."`:
   ```powershell
   cd "c:\Users\sukun\Desktop\Round !\califnco\mobile_app"
   Copy-Item .env.json.example .env.json
   npm install
   npm run sync-env
   ```
3. Start Metro & launch on Android:
   ```powershell
   npm start
   # In a second terminal:
   npm run android
   ```
   Or build an installable APK directly:
   ```powershell
   cd android
   $env:JAVA_HOME="C:\Program Files\Android\Android Studio\jbr"
   .\gradlew.bat assembleDebug
   ```

## 3. Seed the 55 Water-Purifier Products

Option A (recommended): Sign into `admin_panel/` as an `admin` user -> open **Products** -> click **Seed 55 Catalog Products**.

Option B (CLI):
```powershell
cd "c:\Users\sukun\Desktop\Round !\califnco"
node --env-file=admin_panel/.env.local scripts/seed_products.mjs <admin-email> <admin-password>
```

## 4. Automation (`automation/`)

See [automation/README.md](automation/README.md) for n8n Docker setup, Google Sheets template, and Meta Instagram Graph API pre-flight requirements.

## Security & Git Hygiene

- `.env`, `.env.*` (except `.env.example`), `.env.json`, `mobile_app/src/config/localEnv.js`, `google-services.json`, and service-account JSONs are excluded in `.gitignore`.
- Never commit API keys, Razorpay secrets, or Meta access tokens.
