import { AppState, type AppStateStatus } from 'react-native';
import { create } from 'zustand';
import {
  asyncStorageGetJSON,
  asyncStorageSetJSON,
  asyncStorageDelete,
  asyncStorageMultiRemove,
} from '../utils/storage';
import { ALL_CATEGORY_SLUG } from '../mock/categories';

export const UI_STORAGE_KEY = 'trendpreneur_ui';
export const ANALYSIS_DRAFT_STORAGE_KEY = 'trendpreneur_analysis_draft';

export type ThemePreference = 'light' | 'system';

export interface AnalysisDraft {
  productKeyword: string;
  selectedProductSlug: string | null;
  targetBudget: string;
  notes: string;
  updatedAt: string | null;
}

export interface LifecycleLogEntry {
  id: string;
  from: AppStateStatus;
  to: AppStateStatus;
  note: string;
  at: string;
}

export const EMPTY_ANALYSIS_DRAFT: AnalysisDraft = {
  productKeyword: '',
  selectedProductSlug: null,
  targetBudget: '',
  notes: '',
  updatedAt: null,
};

export function hasNonEmptyDraft(draft: AnalysisDraft): boolean {
  return Boolean(
    draft.productKeyword.trim() ||
      draft.selectedProductSlug ||
      draft.targetBudget.trim() ||
      draft.notes.trim()
  );
}

interface UIState {
  recentSearches: string[];
  hasSeenIntro: boolean;
  simulateAiFailure: boolean;
  lastSelectedCategory: string;
  themePreference: ThemePreference;
  showLifecycleIndicator: boolean;
  analysisDraft: AnalysisDraft;
  isHydrated: boolean;

  // App Lifecycle live status
  appState: AppStateStatus;
  lastBackgroundedAt: string | null;
  lastAutoSavedAt: string | null;
  autoSaveStatus: 'idle' | 'saving' | 'saved';
  lifecycleLogs: LifecycleLogEntry[];

  addRecentSearch: (q: string) => void;
  clearRecentSearches: () => void;
  setHasSeenIntro: (v: boolean) => void;
  setSimulateAiFailure: (v: boolean) => void;
  setLastSelectedCategory: (category: string) => void;
  setThemePreference: (theme: ThemePreference) => void;
  setShowLifecycleIndicator: (visible: boolean) => void;

  updateAnalysisDraft: (patch: Partial<AnalysisDraft>) => void;
  clearAnalysisDraft: () => Promise<void>;
  persistAnalysisDraft: () => Promise<void>;
  hydrateDraftFromStorage: () => Promise<void>;

  setAutoSaveStatus: (status: 'idle' | 'saving' | 'saved', savedAt?: string) => void;
  recordLifecycleTransition: (from: AppStateStatus, to: AppStateStatus, note: string) => void;

  initialize: () => Promise<void>;
  resetUiStorage: () => Promise<void>;
}

interface UIStorage {
  recentSearches: string[];
  hasSeenIntro: boolean;
  simulateAiFailure: boolean;
  lastSelectedCategory: string;
  themePreference: ThemePreference;
  showLifecycleIndicator: boolean;
}

export function normalizeAppState(state: string | null | undefined): AppStateStatus {
  if (
    state === 'active' ||
    state === 'background' ||
    state === 'inactive' ||
    state === 'unknown' ||
    state === 'extension'
  ) {
    return state;
  }
  return 'active';
}

export const useUiStore = create<UIState>((set, get) => ({
  recentSearches: [],
  hasSeenIntro: false,
  simulateAiFailure: false,
  lastSelectedCategory: ALL_CATEGORY_SLUG,
  themePreference: 'light',
  showLifecycleIndicator: true,
  analysisDraft: { ...EMPTY_ANALYSIS_DRAFT },
  isHydrated: false,

  appState: normalizeAppState(AppState.currentState),
  lastBackgroundedAt: null,
  lastAutoSavedAt: null,
  autoSaveStatus: 'idle',
  lifecycleLogs: [],

  addRecentSearch: (q) => {
    const trimmed = q.trim();
    if (!trimmed) return;
    const existing = get().recentSearches.filter((s) => s.toLowerCase() !== trimmed.toLowerCase());
    const updated = [trimmed, ...existing].slice(0, 5);
    set({ recentSearches: updated });
    persistUiPrefs();
  },

  clearRecentSearches: () => {
    set({ recentSearches: [] });
    persistUiPrefs();
  },

  setHasSeenIntro: (v) => {
    set({ hasSeenIntro: v });
    persistUiPrefs();
  },

  setSimulateAiFailure: (v) => {
    set({ simulateAiFailure: v });
    persistUiPrefs();
  },

  setLastSelectedCategory: (category) => {
    set({ lastSelectedCategory: category });
    persistUiPrefs();
  },

  setThemePreference: (theme) => {
    set({ themePreference: theme });
    persistUiPrefs();
  },

  setShowLifecycleIndicator: (visible) => {
    set({ showLifecycleIndicator: visible });
    persistUiPrefs();
  },

  updateAnalysisDraft: (patch) => {
    const prev = get().analysisDraft;
    const updatedAt = new Date().toISOString();
    const nextDraft: AnalysisDraft = {
      ...prev,
      ...patch,
      updatedAt,
    };
    set({
      analysisDraft: nextDraft,
      autoSaveStatus: 'saved',
      lastAutoSavedAt: updatedAt,
    });
    asyncStorageSetJSON<AnalysisDraft>(ANALYSIS_DRAFT_STORAGE_KEY, nextDraft).catch(() => {});
  },

  clearAnalysisDraft: async () => {
    set({
      analysisDraft: { ...EMPTY_ANALYSIS_DRAFT },
      autoSaveStatus: 'idle',
      lastAutoSavedAt: null,
    });
    await asyncStorageDelete(ANALYSIS_DRAFT_STORAGE_KEY);
  },

  persistAnalysisDraft: async () => {
    const draft = get().analysisDraft;
    set({ autoSaveStatus: 'saving' });
    const now = new Date().toISOString();
    const payload: AnalysisDraft = {
      ...draft,
      updatedAt: draft.updatedAt ?? now,
    };
    await asyncStorageSetJSON<AnalysisDraft>(ANALYSIS_DRAFT_STORAGE_KEY, payload);
    set({
      analysisDraft: payload,
      autoSaveStatus: 'saved',
      lastAutoSavedAt: now,
    });
  },

  hydrateDraftFromStorage: async () => {
    const savedDraft = await asyncStorageGetJSON<AnalysisDraft>(ANALYSIS_DRAFT_STORAGE_KEY);
    if (savedDraft) {
      set({
        analysisDraft: {
          ...EMPTY_ANALYSIS_DRAFT,
          ...savedDraft,
        },
        lastAutoSavedAt: savedDraft.updatedAt ?? get().lastAutoSavedAt,
      });
    }
  },

  setAutoSaveStatus: (status, savedAt) => {
    set({
      autoSaveStatus: status,
      ...(savedAt ? { lastAutoSavedAt: savedAt } : {}),
    });
  },

  recordLifecycleTransition: (from, to, note) => {
    const now = new Date().toISOString();
    const entry: LifecycleLogEntry = {
      id: `lc_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      from,
      to,
      note,
      at: now,
    };
    set((s) => ({
      appState: to,
      lastBackgroundedAt: to === 'background' || to === 'inactive' ? now : s.lastBackgroundedAt,
      lifecycleLogs: [entry, ...s.lifecycleLogs].slice(0, 10),
    }));
  },

  initialize: async () => {
    const [savedUi, savedDraft] = await Promise.all([
      asyncStorageGetJSON<Partial<UIStorage>>(UI_STORAGE_KEY),
      asyncStorageGetJSON<Partial<AnalysisDraft>>(ANALYSIS_DRAFT_STORAGE_KEY),
    ]);

    set({
      recentSearches: savedUi?.recentSearches ?? [],
      hasSeenIntro: savedUi?.hasSeenIntro ?? false,
      simulateAiFailure: savedUi?.simulateAiFailure ?? false,
      lastSelectedCategory: savedUi?.lastSelectedCategory ?? ALL_CATEGORY_SLUG,
      themePreference: savedUi?.themePreference ?? 'light',
      showLifecycleIndicator: savedUi?.showLifecycleIndicator ?? true,
      analysisDraft: savedDraft
        ? { ...EMPTY_ANALYSIS_DRAFT, ...savedDraft }
        : { ...EMPTY_ANALYSIS_DRAFT },
      lastAutoSavedAt: savedDraft?.updatedAt ?? null,
      autoSaveStatus: savedDraft && hasNonEmptyDraft({ ...EMPTY_ANALYSIS_DRAFT, ...savedDraft }) ? 'saved' : 'idle',
      isHydrated: true,
    });
  },

  resetUiStorage: async () => {
    await asyncStorageMultiRemove([UI_STORAGE_KEY, ANALYSIS_DRAFT_STORAGE_KEY]);
    set({
      recentSearches: [],
      hasSeenIntro: false,
      simulateAiFailure: false,
      lastSelectedCategory: ALL_CATEGORY_SLUG,
      themePreference: 'light',
      showLifecycleIndicator: true,
      analysisDraft: { ...EMPTY_ANALYSIS_DRAFT },
      lastBackgroundedAt: null,
      lastAutoSavedAt: null,
      autoSaveStatus: 'idle',
      lifecycleLogs: [],
    });
  },
}));

function persistUiPrefs() {
  const s = useUiStore.getState();
  asyncStorageSetJSON<UIStorage>(UI_STORAGE_KEY, {
    recentSearches: s.recentSearches,
    hasSeenIntro: s.hasSeenIntro,
    simulateAiFailure: s.simulateAiFailure,
    lastSelectedCategory: s.lastSelectedCategory,
    themePreference: s.themePreference,
    showLifecycleIndicator: s.showLifecycleIndicator,
  }).catch(() => {});
}
