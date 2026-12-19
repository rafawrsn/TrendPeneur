import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import * as DocumentPicker from 'expo-document-picker';
import {
  ArrowLeft,
  FileText,
  FolderOpen,
  Trash2,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, typography, spacing, radius } from '@/src/theme/tokens';
import { Button } from '@/src/components/ui/Button';
import { Card } from '@/src/components/ui/Card';
import { Badge } from '@/src/components/ui/Badge';
import { useToast } from '@/src/components/ui/Toast';

function formatFileSize(bytes?: number): string {
  if (bytes == null) return 'Tidak diketahui';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(2)} KB (${bytes} B)`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB (${bytes} B)`;
}

export default function DocumentPickerScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const toast = useToast();

  // [REQUIREMENT: useState] - Menyimpan metadata dokumen yang dipilih dari perangkat
  const [selectedFile, setSelectedFile] = useState<DocumentPicker.DocumentPickerAsset | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPicking, setIsPicking] = useState(false);

  // [REQUIREMENT: async/await & expo-document-picker] - Membuka UI pemilih dokumen native
  const handlePickDocument = async () => {
    setIsPicking(true);
    setErrorMessage(null);
    setStatusMessage(null);

    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: '*/*',
        copyToCacheDirectory: true,
        multiple: false,
      });

      if (result.canceled) {
        setStatusMessage('Pemilihan dokumen dibatalkan oleh pengguna.');
        toast.show('Pemilihan dokumen dibatalkan.', 'info');
      } else if (result.assets && result.assets.length > 0) {
        const asset = result.assets[0];
        setSelectedFile(asset);
        setStatusMessage('Dokumen berhasil dipilih.');
        toast.show('Dokumen berhasil dipilih!', 'success');
      }
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : 'Terjadi kesalahan saat memilih dokumen.';
      setErrorMessage(msg);
      toast.show('Gagal membuka pemilih dokumen.', 'error');
    } finally {
      setIsPicking(false);
    }
  };

  const handleClearFile = () => {
    setSelectedFile(null);
    setStatusMessage(null);
    setErrorMessage(null);
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Pressable
          onPress={() => router.back()}
          accessibilityLabel="Kembali"
          accessibilityRole="button"
          style={styles.backButton}
        >
          <ArrowLeft size={22} color={colors.text} strokeWidth={2} />
        </Pressable>
        <Text style={styles.headerTitle}>Document Picker</Text>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + spacing.xxxl },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <Card style={styles.actionCard}>
          <View style={styles.iconCircle}>
            <FolderOpen size={32} color={colors.primary} strokeWidth={2} />
          </View>
          <Text style={styles.title}>Pilih Dokumen Perangkat</Text>
          <Text style={styles.subtitle}>
            Pilih satu file dokumen (PDF, gambar, teks, atau lainnya) menggunakan UI sistem perangkat tanpa memerlukan izin penyimpanan tambahan.
          </Text>
          <Button
            label={isPicking ? 'Membuka Dokumen...' : 'Pilih Dokumen'}
            onPress={handlePickDocument}
            loading={isPicking}
            fullWidth
            icon={<FolderOpen size={18} color="#FFFFFF" strokeWidth={2} />}
          />
        </Card>

        {errorMessage && (
          <Card style={styles.errorCard}>
            <View style={styles.statusRow}>
              <AlertCircle size={18} color={colors.danger} strokeWidth={2} />
              <Text style={styles.errorText}>{errorMessage}</Text>
            </View>
          </Card>
        )}

        {statusMessage && !errorMessage && (
          <Card style={styles.statusCard}>
            <View style={styles.statusRow}>
              <CheckCircle2
                size={18}
                color={selectedFile ? colors.success : colors.textMuted}
                strokeWidth={2}
              />
              <Text style={styles.statusText}>{statusMessage}</Text>
            </View>
          </Card>
        )}

        {selectedFile ? (
          <Card style={styles.resultCard}>
            <View style={styles.resultHeader}>
              <View style={styles.resultTitleGroup}>
                <FileText size={20} color={colors.primary} strokeWidth={2} />
                <Text style={styles.resultTitle}>Informasi Dokumen</Text>
              </View>
              <Badge label="Terpilih" variant="success" />
            </View>

            <View style={styles.metaList}>
              <View style={styles.metaItem}>
                <Text style={styles.metaLabel}>Nama File (name)</Text>
                <Text style={styles.metaValue}>{selectedFile.name}</Text>
              </View>

              <View style={styles.metaItem}>
                <Text style={styles.metaLabel}>Ukuran (size)</Text>
                <Text style={styles.metaValue}>{formatFileSize(selectedFile.size)}</Text>
              </View>

              <View style={styles.metaItem}>
                <Text style={styles.metaLabel}>Tipe MIME (mimeType)</Text>
                <Text style={styles.metaValue}>
                  {selectedFile.mimeType ?? 'Tidak diketahui'}
                </Text>
              </View>

              <View style={styles.metaItem}>
                <Text style={styles.metaLabel}>Lokasi URI (uri)</Text>
                <Text style={styles.metaUri} selectable>
                  {selectedFile.uri}
                </Text>
              </View>
            </View>

            <Button
              label="Hapus Pilihan"
              variant="secondary"
              size="sm"
              onPress={handleClearFile}
              fullWidth
              icon={<Trash2 size={16} color={colors.primary} strokeWidth={2} />}
            />
          </Card>
        ) : (
          <Card style={styles.emptyCard}>
            <Text style={styles.emptyText}>
              Belum ada dokumen yang dipilih. Tekan tombol &quot;Pilih Dokumen&quot; di atas untuk memilih file dari perangkat.
            </Text>
          </Card>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  backButton: {
    padding: spacing.xs,
  },
  headerTitle: {
    fontSize: typography.sizes.h2,
    fontFamily: typography.fontFamilySemiBold,
    color: colors.text,
  },
  content: {
    padding: spacing.lg,
    gap: spacing.md,
  },
  actionCard: {
    alignItems: 'center',
    padding: spacing.xl,
    gap: spacing.md,
  },
  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: typography.sizes.h2,
    fontFamily: typography.fontFamilyBold,
    color: colors.text,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: typography.sizes.bodySmall,
    fontFamily: typography.fontFamily,
    color: colors.textMuted,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: spacing.xs,
  },
  statusCard: {
    padding: spacing.md,
  },
  errorCard: {
    padding: spacing.md,
    borderColor: colors.danger,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  statusText: {
    flex: 1,
    fontSize: typography.sizes.bodySmall,
    fontFamily: typography.fontFamilyMedium,
    color: colors.text,
  },
  errorText: {
    flex: 1,
    fontSize: typography.sizes.bodySmall,
    fontFamily: typography.fontFamilyMedium,
    color: colors.danger,
  },
  resultCard: {
    gap: spacing.md,
  },
  resultHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  resultTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  resultTitle: {
    fontSize: typography.sizes.h3,
    fontFamily: typography.fontFamilyBold,
    color: colors.text,
  },
  metaList: {
    gap: spacing.sm,
    backgroundColor: colors.bg,
    padding: spacing.md,
    borderRadius: radius.small,
  },
  metaItem: {
    gap: 2,
  },
  metaLabel: {
    fontSize: typography.sizes.caption,
    fontFamily: typography.fontFamilyMedium,
    color: colors.textMuted,
  },
  metaValue: {
    fontSize: typography.sizes.bodySmall,
    fontFamily: typography.fontFamilySemiBold,
    color: colors.text,
  },
  metaUri: {
    fontSize: typography.sizes.caption,
    fontFamily: typography.fontFamily,
    color: colors.textMuted,
  },
  emptyCard: {
    padding: spacing.lg,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: typography.sizes.bodySmall,
    fontFamily: typography.fontFamily,
    color: colors.textMuted,
    textAlign: 'center',
    lineHeight: 20,
  },
});
