import { Linking, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type * as DocumentPicker from 'expo-document-picker';
import { Directory, File, Paths } from 'expo-file-system';

const BUSINESS_DOCS_DIR = 'business-documents';
const BUSINESS_DOCS_STORAGE_KEY = '@trendpreneur/business-documents:v1';

export const SUPPORTED_BUSINESS_DOC_MIME_TYPES: string[] = [
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'image/*',
];

export type BusinessDocumentTypeLabel =
  | 'PDF'
  | 'DOCX'
  | 'XLSX'
  | 'PPTX'
  | 'Gambar'
  | 'Dokumen';

export interface BusinessDocument {
  id: string;
  name: string;
  uri: string;
  mimeType: string | null;
  size: number | null;
  extension: string;
  typeLabel: BusinessDocumentTypeLabel;
  addedAt: string;
}

function extractExtension(filename: string): string {
  const parts = filename.toLowerCase().split('.');
  return parts.length > 1 ? parts[parts.length - 1] : '';
}

export function classifyDocumentType(
  filename: string,
  mimeType?: string | null,
): BusinessDocumentTypeLabel {
  const ext = extractExtension(filename);
  const mime = (mimeType ?? '').toLowerCase();

  if (ext === 'pdf' || mime === 'application/pdf') return 'PDF';
  if (
    ext === 'docx' ||
    ext === 'doc' ||
    mime.includes('wordprocessingml') ||
    mime === 'application/msword'
  ) {
    return 'DOCX';
  }
  if (
    ext === 'xlsx' ||
    ext === 'xls' ||
    mime.includes('spreadsheetml') ||
    mime === 'application/vnd.ms-excel'
  ) {
    return 'XLSX';
  }
  if (
    ext === 'pptx' ||
    ext === 'ppt' ||
    mime.includes('presentationml') ||
    mime === 'application/vnd.ms-powerpoint'
  ) {
    return 'PPTX';
  }
  if (
    mime.startsWith('image/') ||
    ['jpg', 'jpeg', 'png', 'webp', 'gif', 'heic'].includes(ext)
  ) {
    return 'Gambar';
  }
  return 'Dokumen';
}

export function isImageDocument(doc: Pick<BusinessDocument, 'typeLabel' | 'mimeType'>): boolean {
  return doc.typeLabel === 'Gambar' || (doc.mimeType ?? '').toLowerCase().startsWith('image/');
}

export function formatDocumentSize(bytes: number | null | undefined): string {
  if (bytes == null || Number.isNaN(bytes)) return 'Ukuran tidak diketahui';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function sanitizeFilename(name: string): string {
  const cleaned = name.replace(/[^a-zA-Z0-9._-]/g, '_');
  return cleaned || `dokumen-${Date.now()}`;
}

function documentFileExists(uri: string): boolean {
  if (!uri) return false;
  if (Platform.OS === 'web') return true;
  try {
    return new File(uri).exists;
  } catch {
    return false;
  }
}

function deleteDocumentFile(uri: string): void {
  if (!uri || Platform.OS === 'web') return;
  try {
    const file = new File(uri);
    if (file.exists) {
      file.delete();
    }
  } catch {
    // Ignore errors when deleting missing or inaccessible files
  }
}

export async function loadBusinessDocuments(): Promise<BusinessDocument[]> {
  try {
    const raw = await AsyncStorage.getItem(BUSINESS_DOCS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as BusinessDocument[];
    if (!Array.isArray(parsed)) return [];

    const validDocs = parsed.filter(
      (doc) => doc && typeof doc.id === 'string' && typeof doc.uri === 'string' && documentFileExists(doc.uri),
    );

    if (validDocs.length !== parsed.length) {
      await AsyncStorage.setItem(BUSINESS_DOCS_STORAGE_KEY, JSON.stringify(validDocs));
    }

    return validDocs;
  } catch {
    return [];
  }
}

async function persistDocumentList(docs: BusinessDocument[]): Promise<void> {
  await AsyncStorage.setItem(BUSINESS_DOCS_STORAGE_KEY, JSON.stringify(docs));
}

export interface SaveBusinessDocumentResult {
  documents: BusinessDocument[];
  document: BusinessDocument;
  isDuplicate: boolean;
}

function isSameDocument(
  existing: BusinessDocument,
  asset: DocumentPicker.DocumentPickerAsset,
): boolean {
  const sameName =
    existing.name.trim().toLowerCase() === asset.name.trim().toLowerCase();
  if (!sameName) return false;

  if (existing.size != null && asset.size != null) {
    return existing.size === asset.size;
  }

  return (existing.mimeType ?? null) === (asset.mimeType ?? null);
}

export async function saveBusinessDocument(
  asset: DocumentPicker.DocumentPickerAsset,
  existingDocs: BusinessDocument[],
): Promise<SaveBusinessDocumentResult> {
  const existingDuplicate = existingDocs.find(
    (doc) => isSameDocument(doc, asset) && documentFileExists(doc.uri),
  );

  if (existingDuplicate) {
    if (Platform.OS !== 'web' && asset.uri !== existingDuplicate.uri) {
      deleteDocumentFile(asset.uri);
    }
    return {
      documents: existingDocs,
      document: existingDuplicate,
      isDuplicate: true,
    };
  }

  let finalUri = asset.uri;

  if (Platform.OS !== 'web') {
    const docsDir = new Directory(Paths.document, BUSINESS_DOCS_DIR);
    if (!docsDir.exists) {
      docsDir.create({ intermediates: true, idempotent: true });
    }

    const safeName = sanitizeFilename(asset.name);
    const destFilename = `${Date.now()}-${safeName}`;
    const destFile = new File(docsDir, destFilename);
    const sourceFile = new File(asset.uri);

    if (sourceFile.uri !== destFile.uri) {
      await sourceFile.copy(destFile);
    }

    finalUri = destFile.uri;

    if (sourceFile.uri !== destFile.uri) {
      try {
        if (sourceFile.exists) {
          sourceFile.delete();
        }
      } catch {
        // Ignore cache cleanup errors
      }
    }
  }

  const newDoc: BusinessDocument = {
    id: `doc-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    name: asset.name,
    uri: finalUri,
    mimeType: asset.mimeType ?? null,
    size: asset.size ?? null,
    extension: extractExtension(asset.name),
    typeLabel: classifyDocumentType(asset.name, asset.mimeType),
    addedAt: new Date().toISOString(),
  };

  const updated = [newDoc, ...existingDocs];
  await persistDocumentList(updated);
  return {
    documents: updated,
    document: newDoc,
    isDuplicate: false,
  };
}

export async function deleteBusinessDocument(
  docId: string,
  existingDocs: BusinessDocument[],
): Promise<BusinessDocument[]> {
  const target = existingDocs.find((d) => d.id === docId);
  if (target) {
    deleteDocumentFile(target.uri);
  }
  const updated = existingDocs.filter((d) => d.id !== docId);
  await persistDocumentList(updated);
  return updated;
}

export async function openBusinessDocument(doc: BusinessDocument): Promise<void> {
  if (Platform.OS === 'web') {
    const supported = await Linking.canOpenURL(doc.uri);
    if (!supported) {
      throw new Error('Dokumen tidak dapat dibuka di browser ini.');
    }
    await Linking.openURL(doc.uri);
    return;
  }

  const file = new File(doc.uri);
  if (!file.exists) {
    throw new Error('File dokumen tidak lagi ditemukan di penyimpanan perangkat.');
  }

  const canPreview = await File.canPreview(file);
  if (!canPreview) {
    throw new Error(
      'Tidak ada aplikasi di perangkat yang mendukung pratinjau tipe dokumen ini.',
    );
  }

  await File.preview(file, {
    title: doc.name,
    ...(doc.mimeType ? { mimeType: doc.mimeType } : {}),
  });
}
