# Week 14 — Initial Project Audit & Improvements

**Project:** TrendPreneur (React Native + Expo SDK 58 + Expo Router + TypeScript)  
**Audit Date:** 2026-12-19

## 1. Existing Implementation Summary

- **Navigation:** Expo Router (`app/_layout.tsx` Stack + `app/(tabs)/_layout.tsx` Tabs: Beranda, Sekitar, AI Analyst, Akun).
- **State Management:** Zustand (`session`, `location`, `push`, `ui`) + TanStack React Query (`QueryClient` with `retry: 1`, `staleTime: 5 min`).
- **API Layer:** Clean abstraction (`src/api/service.ts`) switched via `IS_MOCK` between `MockTrendPreneurService` and `HttpTrendPreneurService`.
- **Authentication & Storage:** `refreshToken` persisted in `expo-secure-store` on native platforms (`src/utils/storage.ts`), `accessToken` held in memory only. Protected routes guarded via `useRequireAuth`.
- **Input Validation:** Zod schemas (`src/utils/validators.ts`) for email, password, name, OTP, notes, and comments.
- **UI & Resilience:** Shared design tokens (`src/theme/tokens.ts`), reusable UI components (`Button`, `Card`, `Badge`, `Chip`, `Input`, `EmptyState`, `ErrorState`, `ErrorBoundary`, `Toast`, `Skeleton`).
- **Device Access:**
  - Camera (`expo-camera` in `app/camera.tsx`)
  - Location & Geofencing (`expo-location` in `app/(tabs)/nearby.tsx` & `src/location/`)
  - Document Picker (`expo-document-picker` in `app/document-picker.tsx`)
  - Push/Local Notifications (`expo-notifications` + `expo-device` in `src/push/`, `app/settings.tsx`, `app/push-lab.tsx`)
  - Image Picker & File System (`expo-image-picker`, `expo-file-system` in `app/premium/upload-proof.tsx`)
  - Clipboard (`expo-clipboard` in `app/premium/payment.tsx`)

## 2. Problems Identified

| Area | Issue Found | Severity | Status |
|---|---|---|---|
| App Identity | Missing `android.package`, `android.versionCode`, `ios.buildNumber`, `android.adaptiveIcon`, and explicit `splash` config in `app.json`. | HIGH | Fixed |
| Android Permissions | Duplicate `ACCESS_COARSE_LOCATION` / `ACCESS_FINE_LOCATION` entries and unused `android.permission.RECORD_AUDIO` in `app.json`. | MEDIUM | Fixed |
| EAS Build | Missing `eas.json` for APK production/preview builds. | HIGH | Fixed |
| HTTP Error Handling | `src/api/httpService.ts` lacked request timeouts, network failure mapping, `res.ok` checks, and safe JSON parsing. | HIGH | Fixed |
| Production Env | `API_URL` fell back to `http://localhost:4000/api/v1` even in production; `DEV_ADMIN_KEY` was exposed outside `__DEV__`; `APP_VERSION` was hardcoded. | MEDIUM | Fixed |
| Logging Hygiene | Un-guarded `console.warn` / `console.error` calls in `src/location/useLocationTracking.ts` and `src/push/*`. | LOW | Fixed |
| Backend URL | No live production backend URL is defined in the repository. | HIGH | Documented (Manual Action Required) |
| EAS Project ID | `extra.eas.projectId` is not linked yet in `app.json`. | MEDIUM | Documented (Manual Action Required) |

## 3. Features Already Satisfying Week 14

- Global `ErrorBoundary` wrapping the app in `app/_layout.tsx`.
- Consistent design system tokens (`colors`, `typography`, `spacing`, `radius`).
- Secure token storage via `expo-secure-store` on native devices (`src/utils/storage.ts`).
- Masked push token logging (`maskToken`) across push services.
- Debug controls (`Push Lab`, `simulateAiFailure`) gated behind `IS_MOCK`.
- Strong input validation via `zod` in `src/utils/validators.ts`.
