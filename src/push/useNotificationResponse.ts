// [REQUIREMENT: Task 03 - Handle Notification Response]
import { useEffect, useRef } from 'react';
import { Platform } from 'react-native';
import { useRouter, type Href } from 'expo-router';
import * as Notifications from 'expo-notifications';
import { useQueryClient } from '@tanstack/react-query';
import { useSessionStore } from '../stores/session';
import { usePushStore } from '../stores/push';

/**
 * Resolves notification payload data to an app route using a STRICT ALLOWLIST.
 * - screen === 'product' -> /product/${id} only if id matches ^[a-z0-9-]+$
 * - screen === 'analysis' -> /analysis/${id} only if id matches ^[A-Za-z0-9_-]+$
 * - Any invalid or unrecognized payload returns null (no navigation, no crash).
 */
export function resolveNotificationTarget(data: unknown): Href | null {
  if (!data || typeof data !== 'object') return null;

  const payload = data as Record<string, unknown>;
  const screen = payload.screen;
  const id = payload.id;

  if (typeof id !== 'string') return null;

  // Pattern validation
  const productRegex = /^[a-z0-9-]+$/;
  const analysisRegex = /^[A-Za-z0-9_-]+$/;

  if (screen === 'product' && productRegex.test(id)) {
    return `/product/${id}` as Href;
  }

  if (screen === 'analysis' && analysisRegex.test(id)) {
    return `/analysis/${id}` as Href;
  }

  return null;
}

/**
 * Hook to handle all notification interactions across all application states:
 * 1. Foreground: Listens to incoming notifications, logs event, invalidates cache
 * 2. Background / Warm: Listens to user tap on notification, extracts payload, navigates to target
 * 3. Terminated / Cold Start: Checks initial notification response after session & router initialization
 */
export function useNotificationResponse() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const isSessionInitialized = useSessionStore((s) => s.isInitialized);
  const addEvent = usePushStore((s) => s.addEvent);

  // Set of handled notification identifiers to prevent duplicate navigations
  const handledIdsRef = useRef<Set<string>>(new Set());

  // 1. Foreground notification listener
  useEffect(() => {
    if (Platform.OS === 'web') return;

    const subscription = Notifications.addNotificationReceivedListener((notification) => {
      const title = notification.request.content.title ?? 'Notifikasi';
      addEvent({
        kind: 'received',
        appState: 'foreground',
        title,
      });

      // Synchronize in-app notification list
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    });

    return () => {
      subscription.remove();
    };
  }, [addEvent, queryClient]);

  // 2. Background / Warm start notification response listener
  useEffect(() => {
    if (Platform.OS === 'web') return;

    const subscription = Notifications.addNotificationResponseReceivedListener((response) => {
      const notifId = response.notification.request.identifier;
      if (handledIdsRef.current.has(notifId)) return;
      handledIdsRef.current.add(notifId);

      const title = response.notification.request.content.title ?? 'Notifikasi';
      addEvent({
        kind: 'tapped',
        appState: 'background',
        title,
      });

      const target = resolveNotificationTarget(response.notification.request.content.data);
      if (target) {
        router.push(target);
      }
    });

    return () => {
      subscription.remove();
    };
  }, [router, addEvent]);

  // 3. Terminated / Cold start notification response
  useEffect(() => {
    if (Platform.OS === 'web' || !isSessionInitialized) return;

    let isMounted = true;
    let coldStartTimer: ReturnType<typeof setTimeout> | null = null;
    async function checkColdStart() {
      try {
        const response = await Notifications.getLastNotificationResponseAsync();
        if (!response || !isMounted) return;

        const notifId = response.notification.request.identifier;
        if (handledIdsRef.current.has(notifId)) return;
        handledIdsRef.current.add(notifId);

        const title = response.notification.request.content.title ?? 'Notifikasi';
        addEvent({
          kind: 'cold-start-tapped',
          appState: 'terminated',
          title,
        });

        const target = resolveNotificationTarget(response.notification.request.content.data);
        if (target) {
          // Defer briefly to ensure navigation tree is fully mounted
          coldStartTimer = setTimeout(() => {
            if (isMounted) {
              router.push(target);
            }
          }, 150);
        }
      } catch (err) {
        console.warn('[Push] Error handling cold start notification:', err);
      }
    }

    checkColdStart();

    return () => {
      isMounted = false;
      if (coldStartTimer) clearTimeout(coldStartTimer);
    };
  }, [isSessionInitialized, router, addEvent]);
}
