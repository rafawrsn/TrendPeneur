import { create } from 'zustand';
import type * as DocumentPicker from 'expo-document-picker';
import {
  type BusinessDocument,
  type SaveBusinessDocumentResult,
  loadBusinessDocuments,
  saveBusinessDocument,
  deleteBusinessDocument,
} from '../utils/documentStorage';

interface BusinessDocumentsState {
  documents: BusinessDocument[];
  isHydrated: boolean;
  isLoading: boolean;
  hydrate: () => Promise<void>;
  addDocument: (
    asset: DocumentPicker.DocumentPickerAsset,
  ) => Promise<SaveBusinessDocumentResult>;
  removeDocument: (docId: string) => Promise<void>;
}

let inFlightHydration: Promise<void> | null = null;

export const useBusinessDocumentsStore = create<BusinessDocumentsState>((set, get) => ({
  documents: [],
  isHydrated: false,
  isLoading: false,

  hydrate: async () => {
    if (get().isHydrated) return;
    if (inFlightHydration) return inFlightHydration;

    set({ isLoading: true });
    inFlightHydration = (async () => {
      try {
        const docs = await loadBusinessDocuments();
        set({ documents: docs, isHydrated: true, isLoading: false });
      } catch {
        set({ isHydrated: true, isLoading: false });
      } finally {
        inFlightHydration = null;
      }
    })();

    return inFlightHydration;
  },

  addDocument: async (asset) => {
    const current = get().documents;
    const result = await saveBusinessDocument(asset, current);
    if (!result.isDuplicate) {
      set({ documents: result.documents });
    }
    return result;
  },

  removeDocument: async (docId) => {
    const current = get().documents;
    const updated = await deleteBusinessDocument(docId, current);
    set({ documents: updated });
  },
}));
