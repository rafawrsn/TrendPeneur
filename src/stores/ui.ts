import { AppState, type AppStateStatus } from 'react-native';
import { create } from 'zustand';
import {
  asyncStorageGetJSON,
  asyncStorageSetJSON,
  asyncStorageDelete,
  asyncStorageMultiRemove,
} from '../utils/storage';
import { ALL_CATEGORY_SLUG } from '../mock/categories';
import { deletePhotoFile, photoFileExists } from '../utils/photoStorage';

export const UI_STORAGE_KEY = 'trendpreneur_ui';
export const ANALYSIS_DRAFT_STORAGE_KEY = 'trendpreneur_analysis_draft';

export type ThemePreference = 'light' | 'system';

export interface AnalysisDraft {
  productKeyword: string;
  selectedProductSlug: string | null;
  targetBudget: string;
  notes: string;
  photoUri: string | null;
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
  photoUri: null,
  updatedAt: null,
};

export function hasNonEmptyDraft(draft: AnalysisDraft): boolean {
  return Boolean(
    draft.productKeyword.trim() ||
      draft.selectedProductSlug ||
      draft.targetBudget.trim() ||
      draft.notes.trim() ||
      draft.photoUri
  );
}

function sanitizeLoadedDraft(savedDraft: Partial<AnalysisDraft> | null): {
  draft: AnalysisDraft;
  hadMissingPhoto: boolean;
} {
  if (!savedDraft) {
    return { draft: { ...EMPTY_ANALYSIS_DRAFT }, hadMissingPhoto: false };
  }
  const merged: AnalysisDraft = {
    productKeyword: savedDraft.productKeyword ?? '',
    selectedProductSlug: savedDraft.selectedProductSlug ?? null,
    targetBudget: savedDraft.targetBudget ?? '',
    notes: savedDraft.notes ?? '',
    photoUri: savedDraft.photoUri ?? null,
    updatedAt: savedDraft.updatedAt ?? null,
  };
  if (merged.photoUri && !photoFileExists(merged.photoUri)) {
    merged.photoUri = null;
    return { draft: merged, hadMissingPhoto: true };
  }
  return { draft: merged, hadMissingPhoto: false };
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
  removeDraftPhoto: () => void;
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
    if (patch.photoUri !== undefined && prev.photoUri && patch.photoUri !== prev.photoUri) {
      deletePhotoFile(prev.photoUri);
    }
    const updatedAt = new Date().toISOString();
    const nextDraft: AnalysisDraft = {
      productKeyword: patch.productKeyword !== undefined ? patch.productKeyword : prev.productKeyword,
      selectedProductSlug:
        patch.selectedProductSlug !== undefined ? patch.selectedProductSlug : prev.selectedProductSlug,
      targetBudget: patch.targetBudget !== undefined ? patch.targetBudget : prev.targetBudget,
      notes: patch.notes !== undefined ? patch.notes : prev.notes,
      photoUri: patch.photoUri !== undefined ? patch.photoUri : prev.photoUri,
      updatedAt,
    };
    set({
      analysisDraft: nextDraft,
      autoSaveStatus: 'saved',
      lastAutoSavedAt: updatedAt,
    });
    asyncStorageSetJSON<AnalysisDraft>(ANALYSIS_DRAFT_STORAGE_KEY, nextDraft).catch(() => {});
  },

  removeDraftPhoto: () => {
    get().updateAnalysisDraft({ photoUri: null });
  },

  clearAnalysisDraft: async () => {
    const prevPhotoUri = get().analysisDraft.photoUri;
    set({
      analysisDraft: { ...EMPTY_ANALYSIS_DRAFT },
      autoSaveStatus: 'idle',
      lastAutoSavedAt: null,
    });
    await asyncStorageDelete(ANALYSIS_DRAFT_STORAGE_KEY);
    deletePhotoFile(prevPhotoUri);
  },

  persistAnalysisDraft: async () => {
    const draft = get().analysisDraft;
    set({ autoSaveStatus: 'saving' });
    const now = new Date().toISOString();
    const payload: AnalysisDraft = {
      productKeyword: draft.productKeyword,
      selectedProductSlug: draft.selectedProductSlug,
      targetBudget: draft.targetBudget,
      notes: draft.notes,
      photoUri: draft.photoUri ?? null,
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
    const savedDraft = await asyncStorageGetJSON<Partial<AnalysisDraft>>(ANALYSIS_DRAFT_STORAGE_KEY);
    if (savedDraft) {
      const { draft, hadMissingPhoto } = sanitizeLoadedDraft(savedDraft);
      set({
        analysisDraft: draft,
        lastAutoSavedAt: draft.updatedAt ?? get().lastAutoSavedAt,
      });
      if (hadMissingPhoto) {
        asyncStorageSetJSON<AnalysisDraft>(ANALYSIS_DRAFT_STORAGE_KEY, draft).catch(() => {});
      }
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

    const { draft, hadMissingPhoto } = sanitizeLoadedDraft(savedDraft);
    if (hadMissingPhoto) {
      asyncStorageSetJSON<AnalysisDraft>(ANALYSIS_DRAFT_STORAGE_KEY, draft).catch(() => {});
    }

    set({
      recentSearches: savedUi?.recentSearches ?? [],
      hasSeenIntro: savedUi?.hasSeenIntro ?? false,
      simulateAiFailure: savedUi?.simulateAiFailure ?? false,
      lastSelectedCategory: savedUi?.lastSelectedCategory ?? ALL_CATEGORY_SLUG,
      themePreference: savedUi?.themePreference ?? 'light',
      showLifecycleIndicator: savedUi?.showLifecycleIndicator ?? true,
      analysisDraft: draft,
      lastAutoSavedAt: draft.updatedAt,
      autoSaveStatus: hasNonEmptyDraft(draft) ? 'saved' : 'idle',
      isHydrated: true,
    });
  },

  resetUiStorage: async () => {
    const prevPhotoUri = get().analysisDraft.photoUri;
    await asyncStorageMultiRemove([UI_STORAGE_KEY, ANALYSIS_DRAFT_STORAGE_KEY]);
    deletePhotoFile(prevPhotoUri);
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
