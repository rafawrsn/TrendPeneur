import React, { useEffect, useState, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Alert,
  ActivityIndicator,
  Modal,
  Image,
} from 'react-native';
import { useRouter } from 'expo-router';
import * as DocumentPicker from 'expo-document-picker';
import {
  ArrowLeft,
  FolderOpen,
  FileText,
  FileSpreadsheet,
  Presentation,
  Image as ImageIcon,
  Eye,
  Trash2,
  Plus,
  X,
} from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, typography, spacing, radius } from '@/src/theme/tokens';
import { Button } from '@/src/components/ui/Button';
import { Card } from '@/src/components/ui/Card';
import { Badge } from '@/src/components/ui/Badge';
import { EmptyState } from '@/src/components/ui/EmptyState';
import { ErrorState } from '@/src/components/ui/ErrorState';
import { useToast } from '@/src/components/ui/Toast';
import { useBusinessDocumentsStore } from '@/src/stores/documents';
import {
  type BusinessDocument,
  type BusinessDocumentTypeLabel,
  SUPPORTED_BUSINESS_DOC_MIME_TYPES,
  formatDocumentSize,
  isImageDocument,
  openBusinessDocument,
} from '@/src/utils/documentStorage';
import { formatDateId } from '@/src/utils/format';

function getDocumentBadgeVariant(
  typeLabel: BusinessDocumentTypeLabel,
): 'accent' | 'success' | 'warning' | 'neutral' {
  switch (typeLabel) {
    case 'PDF':
      return 'warning';
    case 'XLSX':
      return 'success';
    case 'DOCX':
    case 'PPTX':
      return 'accent';
    default:
      return 'neutral';
  }
}

function DocumentTypeIcon({ typeLabel }: { typeLabel: BusinessDocumentTypeLabel }) {
  switch (typeLabel) {
    case 'XLSX':
      return <FileSpreadsheet size={22} color={colors.success} strokeWidth={2} />;
    case 'PPTX':
      return <Presentation size={22} color={colors.warning} strokeWidth={2} />;
    case 'Gambar':
      return <ImageIcon size={22} color={colors.primary} strokeWidth={2} />;
    default:
      return <FileText size={22} color={colors.primary} strokeWidth={2} />;
  }
}

export default function BusinessDocumentsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const toast = useToast();

  const documents = useBusinessDocumentsStore((s) => s.documents);
  const isHydrated = useBusinessDocumentsStore((s) => s.isHydrated);
  const isHydrating = useBusinessDocumentsStore((s) => s.isLoading);
  const hydrate = useBusinessDocumentsStore((s) => s.hydrate);
  const addDocument = useBusinessDocumentsStore((s) => s.addDocument);
  const removeDocument = useBusinessDocumentsStore((s) => s.removeDocument);

  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [previewDoc, setPreviewDoc] = useState<BusinessDocument | null>(null);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    hydrate();
    return () => {
      isMountedRef.current = false;
    };
  }, [hydrate]);

  const handlePickDocument = useCallback(async () => {
    if (isProcessing) return;
    setIsProcessing(true);
    setErrorMessage(null);

    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: SUPPORTED_BUSINESS_DOC_MIME_TYPES,
        copyToCacheDirectory: true,
        multiple: false,
      });

      if (result.canceled) {
        toast.show('Pemilihan dokumen dibatalkan.', 'info');
        return;
      }

      if (result.assets && result.assets.length > 0) {
        const saved = await addDocument(result.assets[0]);
        if (saved.isDuplicate) {
          toast.show(
            `"${saved.document.name}" sudah ada di daftar Dokumen Bisnis.`,
            'info',
          );
        } else {
          toast.show(
            `"${saved.document.name}" ditambahkan ke Dokumen Bisnis.`,
            'success',
          );
        }
      }
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Gagal memilih atau memproses dokumen dari perangkat.';
      if (isMountedRef.current) {
        setErrorMessage(msg);
      }
      toast.show('Gagal memproses dokumen.', 'error');
    } finally {
      if (isMountedRef.current) {
        setIsProcessing(false);
      }
    }
  }, [addDocument, isProcessing, toast]);

  const handleOpenDocument = useCallback(
    async (doc: BusinessDocument) => {
      setErrorMessage(null);
      if (isImageDocument(doc)) {
        setPreviewDoc(doc);
        return;
      }

      try {
        await openBusinessDocument(doc);
      } catch (err: unknown) {
        const msg =
          err instanceof Error
            ? err.message
            : 'Dokumen tidak dapat dibuka di perangkat ini.';
        toast.show(msg, 'error');
      }
    },
    [toast],
  );

  const handleDeleteDocument = useCallback(
    (doc: BusinessDocument) => {
      Alert.alert(
        'Hapus Dokumen',
        `Hapus "${doc.name}" dari daftar Dokumen Bisnis?`,
        [
          { text: 'Batal', style: 'cancel' },
          {
            text: 'Hapus',
            style: 'destructive',
            onPress: async () => {
              try {
                await removeDocument(doc.id);
                toast.show('Dokumen dihapus.', 'info');
              } catch {
                toast.show('Gagal menghapus dokumen.', 'error');
              }
            },
          },
        ],
      );
    },
    [removeDocument, toast],
  );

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
        <Text style={styles.headerTitle}>Dokumen Bisnis</Text>
        <Badge label={`${documents.length} file`} variant="neutral" />
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: Math.max(spacing.xxxl, insets.bottom + spacing.xl) },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <Card style={styles.actionCard}>
          <View style={styles.iconCircle}>
            <FolderOpen size={30} color={colors.primary} strokeWidth={2} />
          </View>
          <Text style={styles.title}>Arsip Dokumen Usaha</Text>
          <Text style={styles.subtitle}>
            Simpan proposal, rencana usaha, laporan keuangan, presentasi, dan lampiran gambar secara lokal di perangkatmu.
          </Text>
          <Text style={styles.supportedHint}>
            Format didukung: PDF, DOCX, XLSX, PPTX, dan Gambar
          </Text>
          <Button
            label={isProcessing ? 'Memproses Dokumen...' : 'Pilih & Tambah Dokumen'}
            onPress={handlePickDocument}
            loading={isProcessing}
            disabled={isProcessing}
            fullWidth
            icon={<Plus size={18} color="#FFFFFF" strokeWidth={2} />}
          />
        </Card>

        {isProcessing && (
          <Card style={styles.loadingCard}>
            <ActivityIndicator size="small" color={colors.primary} />
            <Text style={styles.loadingText}>Menyimpan dokumen ke penyimpanan lokal...</Text>
          </Card>
        )}

        {errorMessage && (
          <ErrorState
            message={errorMessage}
            onRetry={handlePickDocument}
          />
        )}

        {!isHydrated || isHydrating ? (
          <Card style={styles.loadingCard}>
            <ActivityIndicator size="small" color={colors.primary} />
            <Text style={styles.loadingText}>Memuat daftar dokumen tersimpan...</Text>
          </Card>
        ) : documents.length === 0 ? (
          <EmptyState
            title="Belum ada dokumen bisnis"
            message="Tambahkan proposal, spreadsheet modal, atau katalog produk untuk menyimpannya di sini."
            icon={<FolderOpen size={44} color={colors.textSubtle} strokeWidth={1.5} />}
          />
        ) : (
          <View style={styles.listSection}>
            <Text style={styles.sectionTitle}>Daftar Dokumen Tersimpan</Text>
            {documents.map((doc) => (
              <Card key={doc.id} style={styles.docCard}>
                <View style={styles.docTopRow}>
                  <View style={styles.docIconBox}>
                    <DocumentTypeIcon typeLabel={doc.typeLabel} />
                  </View>
                  <View style={styles.docInfo}>
                    <Text style={styles.docName} numberOfLines={2}>
                      {doc.name}
                    </Text>
                    <View style={styles.docMetaRow}>
                      <Badge
                        label={doc.typeLabel}
                        variant={getDocumentBadgeVariant(doc.typeLabel)}
                      />
                      <Text style={styles.docMetaText}>
                        {formatDocumentSize(doc.size)}
                      </Text>
                      <Text style={styles.docMetaText}>•</Text>
                      <Text style={styles.docMetaText}>
                        {formatDateId(doc.addedAt)}
                      </Text>
                    </View>
                    {doc.mimeType ? (
                      <Text style={styles.docMime} numberOfLines={1}>
                        {doc.mimeType}
                      </Text>
                    ) : null}
                  </View>
                </View>

                <View style={styles.docActions}>
                  <Button
                    label="Buka"
                    variant="secondary"
                    size="sm"
                    onPress={() => handleOpenDocument(doc)}
                    icon={<Eye size={15} color={colors.primary} strokeWidth={2} />}
                    style={styles.actionBtn}
                  />
                  <Button
                    label="Hapus"
                    variant="ghost"
                    size="sm"
                    onPress={() => handleDeleteDocument(doc)}
                    icon={<Trash2 size={15} color={colors.danger} strokeWidth={2} />}
                    style={styles.actionBtn}
                  />
                </View>
              </Card>
            ))}
          </View>
        )}
      </ScrollView>

      {/* In-app Image Preview Modal */}
      <Modal
        visible={previewDoc !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setPreviewDoc(null)}
      >
        <View style={[styles.modalBackdrop, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle} numberOfLines={1}>
              {previewDoc?.name ?? 'Pratinjau Gambar'}
            </Text>
            <Pressable
              onPress={() => setPreviewDoc(null)}
              style={styles.modalCloseBtn}
              accessibilityLabel="Tutup pratinjau"
              accessibilityRole="button"
            >
              <X size={22} color="#FFFFFF" strokeWidth={2} />
            </Pressable>
          </View>
          {previewDoc && (
            <View style={styles.modalImageWrap}>
              <Image
                source={{ uri: previewDoc.uri }}
                style={styles.modalImage}
                resizeMode="contain"
              />
            </View>
          )}
        </View>
      </Modal>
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
    minWidth: 44,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: -spacing.sm,
  },
  headerTitle: {
    flex: 1,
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
    gap: spacing.sm,
  },
  iconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs,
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
  },
  supportedHint: {
    fontSize: typography.sizes.caption,
    fontFamily: typography.fontFamilyMedium,
    color: colors.primary,
    textAlign: 'center',
    marginBottom: spacing.sm,
  },
  loadingCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
  },
  loadingText: {
    fontSize: typography.sizes.bodySmall,
    fontFamily: typography.fontFamilyMedium,
    color: colors.textMuted,
  },
  listSection: {
    gap: spacing.sm,
  },
  sectionTitle: {
    fontSize: typography.sizes.h3,
    fontFamily: typography.fontFamilySemiBold,
    color: colors.text,
    marginBottom: spacing.xs,
  },
  docCard: {
    gap: spacing.md,
  },
  docTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
  },
  docIconBox: {
    width: 44,
    height: 44,
    borderRadius: radius.small,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  docInfo: {
    flex: 1,
    gap: 4,
  },
  docName: {
    fontSize: typography.sizes.body,
    fontFamily: typography.fontFamilySemiBold,
    color: colors.text,
    lineHeight: 20,
  },
  docMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  docMetaText: {
    fontSize: typography.sizes.caption,
    fontFamily: typography.fontFamily,
    color: colors.textMuted,
  },
  docMime: {
    fontSize: typography.sizes.caption,
    fontFamily: typography.fontFamily,
    color: colors.textSubtle,
  },
  docActions: {
    flexDirection: 'row',
    gap: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: spacing.sm,
  },
  actionBtn: {
    flex: 1,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.94)',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  modalTitle: {
    flex: 1,
    fontSize: typography.sizes.body,
    fontFamily: typography.fontFamilySemiBold,
    color: '#FFFFFF',
    marginRight: spacing.md,
  },
  modalCloseBtn: {
    minWidth: 44,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalImageWrap: {
    flex: 1,
    padding: spacing.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalImage: {
    width: '100%',
    height: '100%',
  },
});
