import { useEffect, useRef } from 'react';
import { AppState, type AppStateStatus } from 'react-native';
import { useSessionStore } from '../stores/session';
import { useUiStore, normalizeAppState } from '../stores/ui';

export interface UseAppLifecycleOptions {
  /**
   * When true (used at root _layout.tsx), automatically persists analysisDraft
   * and capitalBudget on background/inactive and logs transitions on active.
   */
  syncGlobalStore?: boolean;
  /** Optional screen-level hook invoked when transitioning to background/inactive */
  onBackground?: (nextState: AppStateStatus) => void | Promise<void>;
  /** Optional screen-level hook invoked when returning to active */
  onActive?: (prevState: AppStateStatus) => void | Promise<void>;
}

/**
 * Custom hook observing React Native AppState ('active' | 'inactive' | 'background').
 * - Auto-saves non-sensitive draft & capital state on background/inactive.
 * - Logs transitions & refreshes UI sync on return to active.
 * - Cleans up AppState subscription strictly on unmount to prevent memory leaks.
 */
export function useAppLifecycle(options: UseAppLifecycleOptions = {}) {
  const { syncGlobalStore = false, onBackground, onActive } = options;

  const appStateRef = useRef<AppStateStatus>(normalizeAppState(AppState.currentState));
  const onBackgroundRef = useRef(onBackground);
  const onActiveRef = useRef(onActive);

  useEffect(() => {
    onBackgroundRef.current = onBackground;
    onActiveRef.current = onActive;
  }, [onBackground, onActive]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', async (nextAppState) => {
      const prevState = appStateRef.current;
      if (prevState === nextAppState) return;
      appStateRef.current = nextAppState;

      if (nextAppState === 'background' || nextAppState === 'inactive') {
        if (syncGlobalStore) {
          const uiStore = useUiStore.getState();
          const sessionStore = useSessionStore.getState();

          uiStore.setAutoSaveStatus('saving');
          try {
            await Promise.all([
              uiStore.persistAnalysisDraft(),
              sessionStore.persistSnapshot(),
            ]);
            uiStore.recordLifecycleTransition(
              prevState,
              nextAppState,
              'Auto-save draf analisis & modal usaha tersimpan',
            );
          } catch {
            uiStore.setAutoSaveStatus('idle');
            uiStore.recordLifecycleTransition(
              prevState,
              nextAppState,
              'Transisi latar belakang (gagal auto-save)',
            );
          }
        }

        if (onBackgroundRef.current) {
          await onBackgroundRef.current(nextAppState);
        }
      } else if (nextAppState === 'active') {
        if (syncGlobalStore) {
          const uiStore = useUiStore.getState();
          await uiStore.hydrateDraftFromStorage();
          uiStore.recordLifecycleTransition(
            prevState,
            nextAppState,
            'Kembali aktif & sinkronisasi state selesai',
          );
        }

        if (onActiveRef.current) {
          await onActiveRef.current(prevState);
        }
      }
    });

    // Strict cleanup prevents duplicate listeners and memory leaks
    return () => {
      subscription.remove();
    };
  }, [syncGlobalStore]);

  const appState = useUiStore((s) => s.appState);
  const lastBackgroundedAt = useUiStore((s) => s.lastBackgroundedAt);
  const lastAutoSavedAt = useUiStore((s) => s.lastAutoSavedAt);
  const autoSaveStatus = useUiStore((s) => s.autoSaveStatus);
  const lifecycleLogs = useUiStore((s) => s.lifecycleLogs);

  return {
    appState,
    lastBackgroundedAt,
    lastAutoSavedAt,
    autoSaveStatus,
    lifecycleLogs,
  };
}
