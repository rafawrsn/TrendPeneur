import Constants from 'expo-constants';

export const IS_DEV = __DEV__;

export const IS_PROD = !__DEV__;

export const IS_MOCK =
  (process.env.EXPO_PUBLIC_USE_MOCK ?? 'true').toLowerCase() !== 'false';

export const API_URL =
  process.env.EXPO_PUBLIC_API_URL ?? (__DEV__ ? 'http://localhost:4000/api/v1' : '');

export const REQUEST_TIMEOUT_MS = 15_000;

export const UPLOAD_TIMEOUT_MS = 30_000;

export const DEV_ADMIN_KEY = IS_DEV ? (process.env.EXPO_PUBLIC_DEV_ADMIN_KEY ?? '') : '';

export const GEOCODER_URL =
  process.env.EXPO_PUBLIC_GEOCODER_URL ?? 'https://nominatim.openstreetmap.org';

export const APP_VERSION = Constants.expoConfig?.version ?? '1.0.0';

export const EAS_PROJECT_ID: string =
  (Constants.expoConfig?.extra?.eas?.projectId as string | undefined) ??
  (Constants.easConfig?.projectId as string | undefined) ??
  process.env.EXPO_PUBLIC_EAS_PROJECT_ID ??
  '';
