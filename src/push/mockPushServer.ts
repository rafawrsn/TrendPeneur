// [REQUIREMENT: Task 02 - Send Push Notification]
// CATATAN PENTING ARSITEKTUR:
// Pengiriman notifikasi langsung dari sisi aplikasi (client) ini HANYA digunakan
// untuk keperluan simulasi demonstrasi praktikum (Sprint 09).
// Pada lingkungan produksi sesungguhnya, pengiriman push notification HARUS melalui
// Application Server (Backend) yang terhubung ke Expo Push Service atau FCM,
// bukan langsung dipanggil dari perangkat mobile pengguna.

import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import type { PushPayload } from '../api/types';

export interface SendPushInput {
  tokens: string[];
  payload: PushPayload;
  delaySeconds?: number;
}

export interface SendPushResult {
  mode: 'expo-api' | 'local-simulated';
  ok: boolean;
  error?: string;
}

/**
 * Mask push token for safe logging (never log full push token).
 * Displays first 20 characters followed by ellipsis.
 */
export function maskToken(token: string): string {
  if (!token) return '(kosong)';
  if (token.length <= 20) return token;
  return `${token.slice(0, 20)}...`;
}

/**
 * Checks whether a given token is a genuine Expo Push Token.
 * Simulated tokens (e.g. ExponentPushToken[SIMULATED-...]) are not sent to Expo API.
 */
function isGenuineExpoToken(token: string): boolean {
  return token.startsWith('ExponentPushToken[') && !token.includes('SIMULATED');
}

/**
 * Sends a push notification to target tokens.
 * - Genuine Expo tokens: Dispatches HTTP request to Expo Push API (https://exp.host/--/api/v2/push/send)
 * - Simulated tokens or fallback/failure: Schedules local notification with identical payload
 */
export async function sendPush({
  tokens,
  payload,
  delaySeconds = 1,
}: SendPushInput): Promise<SendPushResult> {
  // Graceful handling for Web platform
  if (Platform.OS === 'web') {
    return {
      mode: 'local-simulated',
      ok: true,
    };
  }

  const channelId = payload.data.type === 'trend_alert' ? 'trend_alerts' : 'analysis';
  const genuineTokens = tokens.filter(isGenuineExpoToken);

  // If we have at least one genuine token, attempt remote delivery via Expo Push API
  if (genuineTokens.length > 0) {
    try {
      const messages = genuineTokens.map((token) => ({
        to: token,
        title: payload.title,
        body: payload.body,
        data: payload.data,
        sound: 'default',
        channelId,
      }));

      // Log masked token representation
      if (__DEV__) {
        console.log(
          `[PushServer] Sending push via Expo API to ${messages.length} device(s): ${messages
            .map((m) => maskToken(m.to))
            .join(', ')}`
        );
      }

      const response = await fetch('https://exp.host/--/api/v2/push/send', {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Accept-Encoding': 'gzip, deflate',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(messages),
      });

      if (response.ok) {
        return { mode: 'expo-api', ok: true };
      }

      // If Expo API returned an error, log masked info and fall back to local schedule
      if (__DEV__) {
        console.warn(
          `[PushServer] Expo Push API returned status ${response.status}. Falling back to local schedule.`
        );
      }
    } catch (err) {
      if (__DEV__) {
        console.warn(
          '[PushServer] Expo Push API request failed. Falling back to local schedule:',
          err instanceof Error ? err.message : String(err)
        );
      }
    }
  }

  // Simulated token delivery or fallback: Schedule local notification via expo-notifications
  try {
    const triggerSeconds = Math.max(1, delaySeconds);
    await Notifications.scheduleNotificationAsync({
      content: {
        title: payload.title,
        body: payload.body,
        data: payload.data,
        sound: 'default',
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
        seconds: triggerSeconds,
      },
    });

    if (__DEV__) {
      console.log(
        `[PushServer] Local notification scheduled in ${triggerSeconds}s for simulated token(s): ${tokens
          .map(maskToken)
          .join(', ')}`
      );
    }

    return { mode: 'local-simulated', ok: true };
  } catch (err) {
    const errMsg = err instanceof Error ? err.message : String(err);
    if (__DEV__) {
      console.error('[PushServer] Failed to schedule local simulated notification:', errMsg);
    }
    return {
      mode: 'local-simulated',
      ok: false,
      error: errMsg,
    };
  }
}
