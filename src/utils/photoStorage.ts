import { Platform } from 'react-native';
import { Directory, File, Paths } from 'expo-file-system';

const ANALYSIS_PHOTOS_DIR = 'analysis-photos';

/**
 * Checks whether a persisted draft photo still exists on disk.
 * On web, returns true for non-empty URIs since expo-file-system File APIs are native-only.
 */
export function photoFileExists(photoUri: string | null | undefined): boolean {
  if (!photoUri) return false;
  if (Platform.OS === 'web') return true;
  try {
    return new File(photoUri).exists;
  } catch {
    return false;
  }
}

/**
 * Safely deletes a local photo file if it exists.
 */
export function deletePhotoFile(photoUri: string | null | undefined): void {
  if (!photoUri || Platform.OS === 'web') return;
  try {
    const file = new File(photoUri);
    if (file.exists) {
      file.delete();
    }
  } catch {
    // Ignore errors when deleting missing or inaccessible files
  }
}

/**
 * Copies a temporary camera cache photo into `document/analysis-photos/photo-<timestamp>.jpg`,
 * removes any previous draft photo file, and cleans up the original cache file.
 */
export async function persistCapturedPhoto(
  sourceUri: string,
  previousPhotoUri?: string | null,
): Promise<string> {
  if (Platform.OS === 'web') {
    return sourceUri;
  }

  const photosDir = new Directory(Paths.document, ANALYSIS_PHOTOS_DIR);
  if (!photosDir.exists) {
    photosDir.create({ intermediates: true, idempotent: true });
  }

  const filename = `photo-${Date.now()}.jpg`;
  const destFile = new File(photosDir, filename);
  const sourceFile = new File(sourceUri);

  if (sourceFile.uri !== destFile.uri) {
    await sourceFile.copy(destFile);
  }

  if (previousPhotoUri && previousPhotoUri !== destFile.uri && previousPhotoUri !== sourceUri) {
    deletePhotoFile(previousPhotoUri);
  }

  if (sourceFile.uri !== destFile.uri) {
    try {
      if (sourceFile.exists) {
        sourceFile.delete();
      }
    } catch {
      // Ignore cache cleanup errors
    }
  }

  return destFile.uri;
}
