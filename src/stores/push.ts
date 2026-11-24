// [REQUIREMENT: Task 01 - Register Device for Notification]
import { create } from 'zustand';
import type * as Notifications from 'expo-notifications';

export interface PushEvent {
  id: string;
  kind: 'received' | 'tapped' | 'cold-start-tapped';
  appState: 'foreground' | 'background' | 'terminated';
  title: string;
  at: string;
}

export interface PushState {
  permissionStatus: Notifications.PermissionStatus | null;
  token: string | null;
  tokenType: 'expo' | 'simulated' | null;
  registered: boolean;
  lastError: string | null;
  reason: string | null;
  events: PushEvent[];

  setPermissionStatus: (status: Notifications.PermissionStatus | null) => void;
  setTokenData: (
    token: string | null,
    tokenType: 'expo' | 'simulated' | null,
    reason?: string | null
  ) => void;
  setRegistered: (registered: boolean) => void;
  setLastError: (error: string | null) => void;
  addEvent: (event: Omit<PushEvent, 'id' | 'at'>) => void;
  clearEvents: () => void;
  reset: () => void;
}

export const usePushStore = create<PushState>((set) => ({
  permissionStatus: null,
  token: null,
  tokenType: null,
  registered: false,
  lastError: null,
  reason: null,
  events: [],

  setPermissionStatus: (status) => set({ permissionStatus: status }),

  setTokenData: (token, tokenType, reason = null) =>
    set({ token, tokenType, reason: reason ?? null }),

  setRegistered: (registered) => set({ registered }),

  setLastError: (lastError) => set({ lastError }),

  addEvent: (event) =>
    set((state) => {
      const newEvent: PushEvent = {
        ...event,
        id: `evt_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
        at: new Date().toISOString(),
      };
      // Keep up to 30 events maximum
      return {
        events: [newEvent, ...state.events].slice(0, 30),
      };
    }),

  clearEvents: () => set({ events: [] }),

  reset: () =>
    set({
      permissionStatus: null,
      token: null,
      tokenType: null,
      registered: false,
      lastError: null,
      reason: null,
    }),
}));
