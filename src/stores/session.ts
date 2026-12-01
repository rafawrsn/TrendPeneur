import { create } from 'zustand';
import type { User } from '../api/types';
import {
  storageGet,
  storageSet,
  storageDelete,
  asyncStorageGetJSON,
  asyncStorageSetJSON,
  asyncStorageDelete,
} from '../utils/storage';
import { getService, IS_MOCK } from '../api';
import { deriveCapitalBandFromBudget, getDefaultBudgetForBand } from '../config/constants';
import { loadState as loadMockState, clearState as clearMockState, updateMockUserProfile } from '../mock/store';

const REFRESH_TOKEN_KEY = 'trendpreneur_refresh_token';
export const PROFILE_STORAGE_KEY = 'trendpreneur_profile_prefs';

export interface PersistedProfile {
  userId: string | null;
  name: string | null;
  capitalBudget: number | null;
  capitalBand: string | null;
  businessMode: string | null;
  timeCommitment: string | null;
  experience: string | null;
  updatedAt: string;
}

export interface ProfilePatch {
  name?: string;
  capitalBudget?: number | null;
  capitalBand?: string | null;
  businessMode?: string | null;
  timeCommitment?: string | null;
  experience?: string | null;
}

interface SessionState {
  user: User | null;
  isLoggedIn: boolean;
  isPremium: boolean;
  capitalBudget: number | null;
  maxBudget: number | null;
  accessToken: string | null;
  refreshToken: string | null;
  isLoading: boolean;
  isInitialized: boolean;
  lastProfileSyncAt: string | null;

  setUser: (user: User | null) => void;
  setTokens: (access: string | null, refresh: string | null) => void;
  updateProfile: (patch: ProfilePatch) => Promise<void>;
  setCapitalBudget: (budget: number | null) => Promise<void>;
  persistSnapshot: () => Promise<void>;
  logout: () => Promise<void>;
  resetSessionStorage: () => Promise<void>;
  initialize: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

async function saveProfilePrefs(state: Pick<SessionState, 'user' | 'capitalBudget'>): Promise<string> {
  const updatedAt = new Date().toISOString();
  await asyncStorageSetJSON<PersistedProfile>(PROFILE_STORAGE_KEY, {
    userId: state.user?.id ?? null,
    name: state.user?.name ?? null,
    capitalBudget: state.capitalBudget,
    capitalBand: state.user?.capitalBand ?? null,
    businessMode: state.user?.businessMode ?? null,
    timeCommitment: state.user?.timeCommitment ?? null,
    experience: state.user?.experience ?? null,
    updatedAt,
  });
  return updatedAt;
}

export const useSessionStore = create<SessionState>((set, get) => ({
  user: null,
  isLoggedIn: false,
  isPremium: false,
  capitalBudget: null,
  maxBudget: null,
  accessToken: null,
  refreshToken: null,
  isLoading: false,
  isInitialized: false,
  lastProfileSyncAt: null,

  setUser: (user) => {
    const currentBudget = get().capitalBudget;
    const derivedBudget = user
      ? (currentBudget ?? getDefaultBudgetForBand(user.capitalBand))
      : null;
    set({
      user,
      isLoggedIn: Boolean(user),
      isPremium: Boolean(user?.isPremium),
      capitalBudget: derivedBudget,
      maxBudget: derivedBudget,
    });
    if (user) {
      saveProfilePrefs({ user, capitalBudget: derivedBudget }).catch(() => {});
    }
  },

  setTokens: (access, refresh) => {
    set({ accessToken: access, refreshToken: refresh });
    if (refresh) {
      storageSet(REFRESH_TOKEN_KEY, refresh);
    } else {
      storageDelete(REFRESH_TOKEN_KEY);
    }
  },

  updateProfile: async (patch) => {
    const current = get();
    const nextCapitalBudget =
      patch.capitalBudget !== undefined
        ? patch.capitalBudget
        : patch.capitalBand !== undefined
          ? getDefaultBudgetForBand(patch.capitalBand)
          : current.capitalBudget;

    const nextCapitalBand =
      patch.capitalBand !== undefined
        ? patch.capitalBand
        : patch.capitalBudget !== undefined && patch.capitalBudget !== null
          ? deriveCapitalBandFromBudget(patch.capitalBudget)
          : current.user?.capitalBand ?? null;

    const nextUser: User | null = current.user
      ? {
          ...current.user,
          name: patch.name !== undefined ? patch.name : current.user.name,
          capitalBand: nextCapitalBand,
          businessMode:
            patch.businessMode !== undefined ? patch.businessMode : current.user.businessMode,
          timeCommitment:
            patch.timeCommitment !== undefined
              ? patch.timeCommitment
              : current.user.timeCommitment,
          experience:
            patch.experience !== undefined ? patch.experience : current.user.experience,
        }
      : null;

    // Immediately synchronize single source of truth across all screens
    set({
      user: nextUser,
      isLoggedIn: Boolean(nextUser),
      isPremium: Boolean(nextUser?.isPremium),
      capitalBudget: nextCapitalBudget,
      maxBudget: nextCapitalBudget,
    });

    if (IS_MOCK && nextUser) {
      updateMockUserProfile({
        userId: nextUser.id,
        name: nextUser.name,
        capitalBand: nextUser.capitalBand,
        businessMode: nextUser.businessMode ?? null,
        timeCommitment: nextUser.timeCommitment ?? null,
        experience: nextUser.experience ?? null,
      });
    }

    const updatedAt = await saveProfilePrefs({
      user: nextUser,
      capitalBudget: nextCapitalBudget,
    });
    set({ lastProfileSyncAt: updatedAt });
  },

  setCapitalBudget: async (budget) => {
    await get().updateProfile({
      capitalBudget: budget,
      capitalBand: budget !== null ? deriveCapitalBandFromBudget(budget) : null,
    });
  },

  persistSnapshot: async () => {
    const { user, capitalBudget } = get();
    const updatedAt = await saveProfilePrefs({ user, capitalBudget });
    set({ lastProfileSyncAt: updatedAt });
  },

  logout: async () => {
    try {
      await getService().logout();
    } catch {
      // ignore
    }
    set({
      user: null,
      isLoggedIn: false,
      isPremium: false,
      capitalBudget: null,
      maxBudget: null,
      accessToken: null,
      refreshToken: null,
    });
    await storageDelete(REFRESH_TOKEN_KEY);
    await asyncStorageDelete(PROFILE_STORAGE_KEY);
  },

  resetSessionStorage: async () => {
    try {
      await getService().logout();
    } catch {
      // ignore
    }
    await storageDelete(REFRESH_TOKEN_KEY);
    await asyncStorageDelete(PROFILE_STORAGE_KEY);
    if (IS_MOCK) {
      await clearMockState();
    }
    set({
      user: null,
      isLoggedIn: false,
      isPremium: false,
      capitalBudget: null,
      maxBudget: null,
      accessToken: null,
      refreshToken: null,
      lastProfileSyncAt: null,
    });
  },

  initialize: async () => {
    if (get().isInitialized) return;

    if (IS_MOCK) {
      await loadMockState();
    }

    const [storedRefresh, savedProfile] = await Promise.all([
      storageGet(REFRESH_TOKEN_KEY),
      asyncStorageGetJSON<PersistedProfile>(PROFILE_STORAGE_KEY),
    ]);

    if (storedRefresh) {
      try {
        const result = await getService().refreshTokens(storedRefresh);
        let hydratedUser = result.user;

        // Rehydrate persisted profile fields (name, capitalBudget, capitalBand) if for same user
        if (savedProfile && (!savedProfile.userId || savedProfile.userId === hydratedUser.id)) {
          hydratedUser = {
            ...hydratedUser,
            name: savedProfile.name || hydratedUser.name,
            capitalBand: savedProfile.capitalBand ?? hydratedUser.capitalBand,
            businessMode: savedProfile.businessMode ?? hydratedUser.businessMode,
            timeCommitment: savedProfile.timeCommitment ?? hydratedUser.timeCommitment,
            experience: savedProfile.experience ?? hydratedUser.experience,
          };

          if (IS_MOCK) {
            updateMockUserProfile({
              userId: hydratedUser.id,
              name: hydratedUser.name,
              capitalBand: hydratedUser.capitalBand,
              businessMode: hydratedUser.businessMode ?? null,
              timeCommitment: hydratedUser.timeCommitment ?? null,
              experience: hydratedUser.experience ?? null,
            });
          }
        }

        const hydratedBudget =
          savedProfile?.capitalBudget ?? getDefaultBudgetForBand(hydratedUser.capitalBand);

        set({
          user: hydratedUser,
          isLoggedIn: true,
          isPremium: Boolean(hydratedUser.isPremium),
          capitalBudget: hydratedBudget,
          maxBudget: hydratedBudget,
          accessToken: result.accessToken,
          refreshToken: result.refreshToken,
          isInitialized: true,
          lastProfileSyncAt: savedProfile?.updatedAt ?? null,
        });
        await storageSet(REFRESH_TOKEN_KEY, result.refreshToken);
        return;
      } catch {
        await storageDelete(REFRESH_TOKEN_KEY);
      }
    }

    // Restore guest capital budget if any
    const guestBudget = savedProfile?.capitalBudget ?? null;
    set({
      isInitialized: true,
      capitalBudget: guestBudget,
      maxBudget: guestBudget,
      lastProfileSyncAt: savedProfile?.updatedAt ?? null,
    });
  },

  refreshUser: async () => {
    try {
      const user = await getService().getMe();
      const currentBudget = get().capitalBudget;
      const nextBudget = currentBudget ?? getDefaultBudgetForBand(user.capitalBand);
      set({
        user,
        isLoggedIn: true,
        isPremium: Boolean(user.isPremium),
        capitalBudget: nextBudget,
        maxBudget: nextBudget,
      });
      await saveProfilePrefs({ user, capitalBudget: nextBudget });
    } catch {
      // ignore
    }
  },
}));
