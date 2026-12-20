// [REQUIREMENT: Task 01 - Register Device for Notification]
import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import { EAS_PROJECT_ID } from '../config/env';
import { maskToken } from './mockPushServer';

/**
 * Configure global notification handler for the app lifecycle.
 * In SDK 58, shouldShowBanner and shouldShowList govern foreground presentation.
 */
export function setupNotificationHandler(): void {
  if (Platform.OS === 'web') return;

  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  });
}

/**
 * Create Android Notification Channels for categorizing push alerts.
 * Channels are required on Android 8.0+ before push notifications can be displayed.
 */
export async function ensureAndroidChannels(): Promise<void> {
  if (Platform.OS !== 'android') return;

  try {
    // Channel 1: Trend Alerts (High importance)
    await Notifications.setNotificationChannelAsync('trend_alerts', {
      name: 'Tren Produk',
      description: 'Notifikasi perubahan momentum dan produk tren yang sedang naik.',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#0B63CE',
      sound: 'default',
    });

    // Channel 2: Analysis Completed (Default importance)
    await Notifications.setNotificationChannelAsync('analysis', {
      name: 'Hasil Analisis',
      description: 'Notifikasi ketika hasil analisis AI ketahanan usaha telah selesai diproses.',
      importance: Notifications.AndroidImportance.DEFAULT,
      sound: 'default',
    });
  } catch (err) {
    if (__DEV__) {
      console.warn('[Push] Error configuring Android notification channels:', err);
    }
  }
}

/**
 * Check current notification permission status without prompting the user.
 */
export async function getPermissionStatus(): Promise<Notifications.PermissionStatus> {
  if (Platform.OS === 'web') {
    return Notifications.PermissionStatus.UNDETERMINED;
  }
  try {
    const settings = await Notifications.getPermissionsAsync();
    return settings.status;
  } catch (err) {
    if (__DEV__) {
      console.warn('[Push] Failed to check permissions:', err);
    }
    return Notifications.PermissionStatus.UNDETERMINED;
  }
}

/**
 * Request notification runtime permissions from the user.
 */
export async function requestPermission(): Promise<Notifications.PermissionStatus> {
  if (Platform.OS === 'web') {
    return Notifications.PermissionStatus.UNDETERMINED;
  }
  try {
    const settings = await Notifications.requestPermissionsAsync({
      ios: {
        allowAlert: true,
        allowBadge: true,
        allowSound: true,
      },
    });
    return settings.status;
  } catch (err) {
    if (__DEV__) {
      console.warn('[Push] Failed to request permissions:', err);
    }
    return Notifications.PermissionStatus.DENIED;
  }
}

export interface PushTokenResult {
  token: string;
  tokenType: 'expo' | 'simulated';
  reason?: string;
}

/**
 * Retrieve the push notification token.
 * Flow:
 * 1. Verifies physical device (emulators / web cannot obtain real APNs/FCM tokens).
 * 2. Checks EAS project ID configuration.
 * 3. Attempts Notifications.getExpoPushTokenAsync({ projectId }).
 * 4. Fallback on failure (Android Expo Go SDK 53+, missing projectId, or emulator):
 *    generates an ExponentPushToken[SIMULATED-<random>] token with a clear reason.
 * Never throws, never crashes, and never logs the full token.
 */
export async function getPushToken(): Promise<PushTokenResult> {
  // Web fallback
  if (Platform.OS === 'web') {
    return {
      token: `ExponentPushToken[SIMULATED-web-${Math.random().toString(36).substring(2, 8)}]`,
      tokenType: 'simulated',
      reason: 'Push notification tidak didukung di web browser.',
    };
  }

  // Simulator / Emulator fallback
  if (!Device.isDevice) {
    const simulatedToken = `ExponentPushToken[SIMULATED-emulator-${Math.random().toString(36).substring(2, 8)}]`;
    if (__DEV__) {
      console.log(`[Push] Running on emulator, using simulated token: ${maskToken(simulatedToken)}`);
    }
    return {
      token: simulatedToken,
      tokenType: 'simulated',
      reason: 'Emulator/Simulator tidak mendukung token push fisik. Menggunakan token simulasi.',
    };
  }

  const projectId = EAS_PROJECT_ID;
  if (!projectId) {
    const simulatedToken = `ExponentPushToken[SIMULATED-no-eas-${Math.random().toString(36).substring(2, 8)}]`;
    if (__DEV__) {
      console.log(
        `[Push] EAS Project ID not found, using simulated token: ${maskToken(simulatedToken)}`
      );
    }
    return {
      token: simulatedToken,
      tokenType: 'simulated',
      reason: 'EAS Project ID belum diatur. Menggunakan token simulasi.',
    };
  }

  try {
    const tokenResponse = await Notifications.getExpoPushTokenAsync({
      projectId,
    });
    const realToken = tokenResponse.data;
    if (__DEV__) {
      console.log(`[Push] Real Expo push token obtained: ${maskToken(realToken)}`);
    }
    return {
      token: realToken,
      tokenType: 'expo',
    };
  } catch (err) {
    const errMsg = err instanceof Error ? err.message : String(err);
    const simulatedToken = `ExponentPushToken[SIMULATED-fallback-${Math.random().toString(36).substring(2, 8)}]`;
    if (__DEV__) {
      console.warn(
        `[Push] Failed to obtain real Expo Push Token (${errMsg}). Using simulated token: ${maskToken(
          simulatedToken
        )}`
      );
    }
    return {
      token: simulatedToken,
      tokenType: 'simulated',
      reason: `Expo Push Token fisik gagal (${errMsg}). Menggunakan token simulasi.`,
    };
  }
}
