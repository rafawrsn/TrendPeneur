# Week 14 — Testing Checklist

Legend: `PASS` (verified in this session), `FAIL` (failed), `PENDING MANUAL TESTING` (requires device/emulator/EAS execution).

## A. Static & Code Validation

| # | Test Scenario | Expected Result | Status | Actual Result |
|---|---|---|---|---|
| S1 | TypeScript check (`npx tsc --noEmit`) | 0 type errors | FAIL | 1 pre-existing error: `src/utils/storage.ts(2,26): Cannot find module '@react-native-async-storage/async-storage'` (`package.json` lists `2.2.0` but `node_modules` is missing it — run `npm install`). Zero errors in edited Week 14 files. |
| S2 | ESLint on modified Week 14 files | 0 errors | PASS | `ESLINT EXIT=0` (0 errors, 0 warnings) on all 7 modified source files. |
| S3 | Config validation (`app.json`, `eas.json`) | Valid JSON, required Android/iOS IDs and APK buildType set | PASS | Inspected and confirmed. |

## B. Functional Testing (Manual)

| # | Test Scenario | Expected Result | Status | Instructions |
|---|---|---|---|---|
| F1 | Application launches | Splash screen appears, transitions to Beranda without crash | PENDING MANUAL TESTING | Open installed APK or Expo Go and confirm initial render. |
| F2 | Tab & Stack navigation | All 4 tabs + detail/modal screens navigate smoothly | PENDING MANUAL TESTING | Switch between Beranda, Sekitar, AI Analyst, Akun, Camera, Document Picker. |
| F3 | Authentication flow | Login, logout, session restore, and protected route redirects work | PENDING MANUAL TESTING | Test guest access, login with demo account, restart app, logout. |
| F4 | Form validation | Invalid email, short password, invalid OTP show clear errors | PENDING MANUAL TESTING | Submit invalid values in `auth/login`, `auth/register`, `auth/verify-email`. |
| F5 | Core features | Product search, category chips, trend charts, capital profile work | PENDING MANUAL TESTING | Browse categories, open product detail, update capital settings. |
| F6 | API integration (live mode) | Requests succeed with real HTTPS `EXPO_PUBLIC_API_URL` | PENDING MANUAL TESTING | Configure real backend URL and rebuild with `EXPO_PUBLIC_USE_MOCK=false`. |

## C. Device Access Testing (Manual)

| # | Test Scenario | Expected Result | Status | Instructions |
|---|---|---|---|---|
| D1 | Camera permission & preview | Prompt appears when undetermined; CameraView fills screen when granted | PENDING MANUAL TESTING | Open Kamera from Beranda/Akun, grant permission, verify live preview. |
| D2 | Camera flip & capture | Front/back toggle switches cleanly; photo preview shows captured image | PENDING MANUAL TESTING | Tap flip button repeatedly and tap shutter button. |
| D3 | Location permission & fix | Prompt works; latitude, longitude, accuracy display after granting | PENDING MANUAL TESTING | Open Sekitar, grant location, confirm coords and accuracy update. |
| D4 | Document Picker & cancel | File picker opens; metadata (`name`, `size`, `mimeType`, `uri`) displays; cancel keeps app stable | PENDING MANUAL TESTING | Open Document Picker from Akun, pick a file, then reopen and press Cancel. |
| D5 | Notifications (instant / 5s / 10s) | Instant fires immediately; 5s/10s fire after closing app or locking screen | PENDING MANUAL TESTING | Open Akun -> Pengaturan -> Push Lab, test all 3 buttons. |
| D6 | Permission denial & retry | Denying Camera/Location/Notifications never crashes; recovery/settings CTA appears | PENDING MANUAL TESTING | Deny permissions in OS prompt, confirm graceful UI, re-enable in Settings. |

## D. Error Handling Testing (Manual)

| # | Test Scenario | Expected Result | Status | Instructions |
|---|---|---|---|---|
| E1 | Network unavailable | Friendly Indonesian message shown (`NETWORK_ERROR`), no crash | PENDING MANUAL TESTING | Turn on Airplane Mode and trigger API/geocoding actions. |
| E2 | API failure / timeout | Timeout (15s) or non-2xx shows readable error with retry | PENDING MANUAL TESTING | Point `EXPO_PUBLIC_API_URL` to unreachable/slow endpoint in test build. |
| E3 | Invalid input | Inline validation prevents invalid submission | PENDING MANUAL TESTING | Test empty/malformed inputs on auth and upload-proof screens. |
| E4 | Empty data | EmptyState cards display cleanly | PENDING MANUAL TESTING | Search for nonexistent keyword; view empty event logs. |
| E5 | Loading state | Skeletons / ActivityIndicator show during async operations | PENDING MANUAL TESTING | Observe initial load, location fetch, and photo capture. |

## E. Production APK Testing (Manual)

| # | Test Scenario | Expected Result | Status | Instructions |
|---|---|---|---|---|
| P1 | APK build completes | EAS builds `.apk` artifact with exit 0 | PENDING MANUAL TESTING | Run EAS production build command in `week14-release-guide.md`. |
| P2 | APK installs on Android | Installs cleanly as `TrendPreneur` (`com.numbernine.trendpreneur`) | PENDING MANUAL TESTING | Download APK from EAS link and sideload on Android device. |
| P3 | Release launch & core flow | No redbox, no dev-only warnings, all core & device features work | PENDING MANUAL TESTING | Test end-to-end on physical Android device outside Metro. |
