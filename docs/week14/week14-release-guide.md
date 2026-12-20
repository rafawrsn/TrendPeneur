# Week 14 — Release Guide (Android APK via EAS)

## 1. Prerequisites

1. **Expo Account:** Sign up or log in at https://expo.dev.
2. **EAS CLI:** Install globally or run via `npx`:
   ```bash
   npm install -g eas-cli
   eas login
   ```
3. **Link Project to EAS** (required once to generate `extra.eas.projectId` in `app.json`):
   ```bash
   cd TrendPeneur
   eas init
   ```

## 2. Environment Variables

Before building a live production APK connected to a real backend, configure environment variables in your EAS project dashboard (or via `eas env:create`):

- `EXPO_PUBLIC_USE_MOCK`: `"false"` (for live backend) or `"true"` (for standalone offline/demo APK)
- `EXPO_PUBLIC_API_URL`: Your real HTTPS backend URL (not defined in this repository)
- `EXPO_PUBLIC_GEOCODER_URL`: Optional override (defaults to `https://nominatim.openstreetmap.org`)
- `EXPO_PUBLIC_EAS_PROJECT_ID`: Set automatically when linked with `eas init`

> **Important:** Never store private server secrets in `EXPO_PUBLIC_*` variables.

## 3. Build Commands

### Production Android APK (Primary Deliverable)
```bash
cd TrendPeneur
npx eas-cli build --platform android --profile production
```

### Preview Android APK (Demo / Mock Mode Enabled)
```bash
cd TrendPeneur
npx eas-cli build --platform android --profile preview
```

## 4. Install the APK on a Physical Android Device

1. Wait for the EAS build to complete.
2. Open the build download URL or scan the QR code printed by EAS CLI using your Android phone.
3. Download the `.apk` file.
4. If prompted, enable **Install from unknown sources** for your browser/file manager.
5. Install **TrendPreneur** (`com.numbernine.trendpreneur`, version `1.0.0`, versionCode `1`).

## 5. Post-Install Verification

Follow `docs/week14/week14-testing-checklist.md` (Sections B–E):
- Launch app without Metro / Expo Go.
- Verify Beranda, Sekitar (GPS), Document Picker, Camera (permission + flip + capture), and Notifications (instant, 5s, 10s).
- Verify permission denial handling and Airplane Mode behavior.

## 6. Known Release Limitations

- **No Production Backend URL:** The repository does not include a deployed backend URL. Production builds with `EXPO_PUBLIC_USE_MOCK=false` require supplying `EXPO_PUBLIC_API_URL`.
- **Android Keystore / Signing:** EAS manages the Android upload keystore on Expo servers when you run `eas build` for the first time (interactive prompt).
- **EAS Project ID:** `eas init` must be run locally by the repository owner to populate `extra.eas.projectId` (also needed for genuine remote Expo Push tokens on standalone Android builds).
- **Splash & Adaptive Icon Assets:** Currently reuse `./assets/images/icon.png`; dedicated adaptive foreground/background and splash artwork can be supplied later for Play Store polish.
