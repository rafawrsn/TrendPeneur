// [REQUIREMENT: Task 01 - Register Device for Notification]
import { useState, useEffect, useCallback, useRef } from 'react';
import { Platform, Linking, AppState } from 'react-native';
import * as Notifications from 'expo-notifications';
import { useSessionStore } from '../stores/session';
import { usePushStore } from '../stores/push';
import { getService } from '../api';
import {
  ensureAndroidChannels,
  getPermissionStatus,
  requestPermission,
  getPushToken,
} from './notifications';

export function usePushRegistration() {
  const user = useSessionStore((s) => s.user);
  const isSessionInitialized = useSessionStore((s) => s.isInitialized);

  const permissionStatus = usePushStore((s) => s.permissionStatus);
  const token = usePushStore((s) => s.token);
  const tokenType = usePushStore((s) => s.tokenType);
  const registered = usePushStore((s) => s.registered);
  const lastError = usePushStore((s) => s.lastError);
  const setPermissionStatus = usePushStore((s) => s.setPermissionStatus);
  const setTokenData = usePushStore((s) => s.setTokenData);
  const setRegistered = usePushStore((s) => s.setRegistered);
  const setLastError = usePushStore((s) => s.setLastError);
  const resetPush = usePushStore((s) => s.reset);

  const [showExplanationSheet, setShowExplanationSheet] = useState(false);
  const [isRegistering, setIsRegistering] = useState(false);

  const prevUserIdRef = useRef<string | null>(null);

  /**
   * Internal registration worker:
   * 1. Ensures notification channels on Android
   * 2. Retrieves push token (genuine Expo token or simulated fallback)
   * 3. Sends push token to application server / mockService
   */
  const performRegistration = useCallback(async () => {
    if (Platform.OS === 'web') {
      setPermissionStatus(Notifications.PermissionStatus.UNDETERMINED);
      return;
    }

    setIsRegistering(true);
    setLastError(null);

    try {
      await ensureAndroidChannels();
      const tokenResult = await getPushToken();
      setTokenData(tokenResult.token, tokenResult.tokenType, tokenResult.reason);

      const platform = Platform.OS === 'ios' ? 'ios' : 'android';
      await getService().registerDevice({
        pushToken: tokenResult.token,
        tokenType: tokenResult.tokenType,
        platform,
      });

      setRegistered(true);
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : String(err);
      if (__DEV__) {
        console.warn('[Push] Device registration failed:', errMsg);
      }
      setLastError(errMsg);
      setRegistered(false);
    } finally {
      setIsRegistering(false);
    }
  }, [setPermissionStatus, setTokenData, setRegistered, setLastError]);

  /**
   * Triggered when the user taps "Aktifkan Sekarang" from the explanation Sheet
   * or explicitly requests push notifications:
   * 1. Requests system permission
   * 2. If granted -> registers device
   * 3. If denied -> updates permission status so UI can offer "Buka Pengaturan"
   */
  const confirmEnablePush = useCallback(async () => {
    setShowExplanationSheet(false);
    if (Platform.OS === 'web') return;

    const status = await requestPermission();
    setPermissionStatus(status);

    if (status === Notifications.PermissionStatus.GRANTED) {
      await performRegistration();
    }
  }, [setPermissionStatus, performRegistration]);

  /**
   * Entry point for enabling push from UI (e.g. Settings screen).
   * Shows explanation Sheet first (never prompts permission automatically on first launch).
   */
  const enablePush = useCallback(async () => {
    if (Platform.OS === 'web') return;

    const currentStatus = await getPermissionStatus();
    setPermissionStatus(currentStatus);

    if (currentStatus === Notifications.PermissionStatus.GRANTED) {
      // Permission already granted, directly register
      await performRegistration();
    } else {
      // Undetermined or Denied: display explanation Sheet first
      setShowExplanationSheet(true);
    }
  }, [setPermissionStatus, performRegistration]);

  const openSettings = useCallback(() => {
    if (Platform.OS !== 'web') {
      Linking.openSettings().catch(() => {});
    }
  }, []);

  /**
   * Silent permission check & re-registration at app start and when returning from Settings:
   * Always syncs OS permissionStatus into store; if granted and user is authenticated, refreshes registration.
   */
  useEffect(() => {
    if (!isSessionInitialized) return;

    async function checkAndRegisterSilently() {
      const status = await getPermissionStatus();
      setPermissionStatus(status);
      if (status === Notifications.PermissionStatus.GRANTED && user) {
        await performRegistration();
      }
    }

    checkAndRegisterSilently();

    const sub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        checkAndRegisterSilently();
      }
    });

    return () => sub.remove();
  }, [isSessionInitialized, user, setPermissionStatus, performRegistration]);

  /**
   * Handle user logout:
   * Unregister device push token from backend and reset local store.
   */
  useEffect(() => {
    const prevUserId = prevUserIdRef.current;
    prevUserIdRef.current = user?.id ?? null;

    if (prevUserId && !user && token) {
      getService()
        .unregisterDevice(token)
        .catch(() => {});
      resetPush();
    }
  }, [user, token, resetPush]);

  return {
    permissionStatus,
    token,
    tokenType,
    registered,
    lastError,
    isRegistering,
    showExplanationSheet,
    setShowExplanationSheet,
    enablePush,
    confirmEnablePush,
    openSettings,
    refreshStatus: async () => {
      const s = await getPermissionStatus();
      setPermissionStatus(s);
    },
  };
}
