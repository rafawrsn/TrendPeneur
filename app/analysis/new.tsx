import React, { useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Image,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { ArrowLeft, ChevronRight, Wallet, Save, RotateCcw, Trash2 } from 'lucide-react-native';
import { colors, typography, spacing, radius } from '@/src/theme/tokens';
import { Button } from '@/src/components/ui/Button';
import { Card } from '@/src/components/ui/Card';
import { Input } from '@/src/components/ui/Input';
import { Badge } from '@/src/components/ui/Badge';
import { useToast } from '@/src/components/ui/Toast';
import { useSessionStore } from '@/src/stores/session';
import { useUiStore, hasNonEmptyDraft } from '@/src/stores/ui';
import { useRequireAuth } from '@/src/hooks/useRequireAuth';
import { useAppLifecycle } from '@/src/hooks/useAppLifecycle';
import { getService, ApiError, type Product } from '@/src/api';
import { CATEGORIES } from '@/src/mock/categories';
import { getCapitalBandLabel } from '@/src/config/constants';
import { formatRupiah } from '@/src/utils/format';
import { useDebounce } from '@/src/hooks/useDebounce';
import { useQuery } from '@tanstack/react-query';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function NewAnalysisScreen() {
  const router = useRouter();
  const { productId } = useLocalSearchParams<{ productId?: string }>();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  useRequireAuth({
    requirePremium: true,
    returnTo: productId ? `/analysis/new?productId=${productId}` : '/analysis/new',
  });

  const user = useSessionStore((s) => s.user);
  const capitalBudget = useSessionStore((s) => s.capitalBudget);
  const persistSnapshot = useSessionStore((s) => s.persistSnapshot);

  const analysisDraft = useUiStore((s) => s.analysisDraft);
  const updateAnalysisDraft = useUiStore((s) => s.updateAnalysisDraft);
  const removeDraftPhoto = useUiStore((s) => s.removeDraftPhoto);
  const clearAnalysisDraft = useUiStore((s) => s.clearAnalysisDraft);
  const persistAnalysisDraft = useUiStore((s) => s.persistAnalysisDraft);

  // Sync productId param if navigated directly from a product page
  useEffect(() => {
    if (productId && productId !== analysisDraft.selectedProductSlug) {
      updateAnalysisDraft({ selectedProductSlug: productId });
    }
  }, [productId, analysisDraft.selectedProductSlug, updateAnalysisDraft]);

  // Integrate App Lifecycle hook to auto-save draft & capital on background/inactive
  const { appState, autoSaveStatus, lastAutoSavedAt } = useAppLifecycle({
    onBackground: async () => {
      await Promise.all([persistAnalysisDraft(), persistSnapshot()]);
    },
  });

  const search = analysisDraft.productKeyword;
  const selectedSlug = productId ?? analysisDraft.selectedProductSlug;
  const debouncedSearch = useDebounce(search, 250);

  const { data: results } = useQuery({
    queryKey: ['search-analysis', debouncedSearch],
    queryFn: () => getService().searchProducts(debouncedSearch),
    enabled: debouncedSearch.length >= 2,
  });

  const { data: trending } = useQuery({
    queryKey: ['trending-analysis'],
    queryFn: () => getService().getTrendingProducts(undefined, 20),
    enabled: debouncedSearch.length < 2,
  });

  const { data: selectedProduct } = useQuery({
    queryKey: ['product', selectedSlug],
    queryFn: ({ signal }) => getService().getProduct(selectedSlug!, signal),
    enabled: Boolean(selectedSlug),
  });

  const handleStart = async () => {
    if (!selectedSlug) {
      toast.show('Pilih produk dulu.', 'error');
      return;
    }
    if (!user?.capitalBand) {
      toast.show('Isi modal dulu agar rekomendasi sesuai.', 'error');
      router.push('/profile/capital');
      return;
    }
    try {
      const result = await getService().createAnalysis(selectedSlug);
      await clearAnalysisDraft();
      router.replace(`/analysis/running/${result.id}`);
    } catch (e) {
      if (e instanceof ApiError) toast.show(e.indonesianMessage, 'error');
      else toast.show('Gagal memulai analisis.', 'error');
    }
  };

  const productList: Product[] = debouncedSearch.length >= 2 ? (results ?? []) : (trending?.map((t) => t.product) ?? []);
  const draftActive = hasNonEmptyDraft(analysisDraft);
  const capitalSummary = capitalBudget
    ? `${formatRupiah(capitalBudget)} (${getCapitalBandLabel(user?.capitalBand)})`
    : getCapitalBandLabel(user?.capitalBand);

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} accessibilityLabel="Kembali" accessibilityRole="button">
          <ArrowLeft size={22} color={colors.text} strokeWidth={2} />
        </Pressable>
        <Text style={styles.headerTitle}>Analisis Baru</Text>
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          contentContainerStyle={[
            styles.content,
            { paddingBottom: Math.max(spacing.xxxl, insets.bottom + spacing.xl) },
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Card style={styles.capitalCard}>
            <View style={styles.capitalRow}>
              <Wallet size={18} color={colors.primary} strokeWidth={2} />
              <Text style={styles.capitalLabel}>Modal: </Text>
              <Text style={styles.capitalValue} numberOfLines={1}>{capitalSummary}</Text>
            </View>
            <Pressable onPress={() => router.push('/profile/capital')}>
              <Text style={styles.editText}>Ubah</Text>
            </Pressable>
          </Card>

          {/* Draft Persistence & Lifecycle Auto-Save Banner */}
          <View style={styles.draftStatusBar}>
            <View style={styles.draftStatusLeft}>
              <Save size={14} color={colors.success} strokeWidth={2} />
              <Text style={styles.draftStatusText}>
                {autoSaveStatus === 'saving'
                  ? 'Menyimpan draf...'
                  : lastAutoSavedAt
                    ? `Draf tersimpan otomatis (${appState})`
                    : `Auto-save aktif (${appState})`}
              </Text>
            </View>
            {draftActive && (
              <Pressable
                onPress={() => clearAnalysisDraft()}
                style={styles.resetDraftBtn}
                accessibilityLabel="Reset draf"
                accessibilityRole="button"
              >
                <RotateCcw size={13} color={colors.textMuted} strokeWidth={2} />
                <Text style={styles.resetDraftText}>Reset</Text>
              </Pressable>
            )}
          </View>

          <Input
            label="Kata Kunci Produk"
            value={search}
            onChangeText={(text) => updateAnalysisDraft({ productKeyword: text })}
            placeholder="Cari produk, mis. kopi susu, matcha..."
            accessibilityLabel="Kata kunci produk"
          />

          <Input
            label="Target Modal Analisis (Rp)"
            value={analysisDraft.targetBudget}
            onChangeText={(text) => updateAnalysisDraft({ targetBudget: text.replace(/[^0-9]/g, '') })}
            placeholder={capitalBudget ? `Default: ${capitalBudget}` : 'Contoh: 15000000'}
            keyboardType="numeric"
            accessibilityLabel="Target modal analisis"
          />

          <Input
            label="Catatan & Hipotesis Usaha"
            value={analysisDraft.notes}
            onChangeText={(text) => updateAnalysisDraft({ notes: text })}
            placeholder="Tulis catatan target pasar, lokasi, atau strategi pemasaran..."
            multiline
            numberOfLines={3}
            autoCapitalize="sentences"
            accessibilityLabel="Catatan analisis"
          />

          {(selectedSlug || analysisDraft.photoUri) && (
            <Card style={styles.selectedProductCard}>
              {selectedSlug ? (
                <View style={styles.selectedProductHeader}>
                  <View style={styles.selectedProductMeta}>
                    <Text style={styles.selectedProductLabel}>Produk Terpilih</Text>
                    <Text style={styles.selectedProductName}>
                      {selectedProduct?.name ?? selectedSlug}
                    </Text>
                  </View>
                  {selectedProduct?.category ? (
                    <Badge
                      label={
                        CATEGORIES.find((c) => c.slug === selectedProduct.category)?.name ??
                        selectedProduct.category
                      }
                      variant="info"
                    />
                  ) : null}
                </View>
              ) : null}

              {analysisDraft.photoUri ? (
                <View
                  style={[
                    styles.attachedPhotoRow,
                    selectedSlug ? styles.attachedPhotoRowWithBorder : undefined,
                  ]}
                >
                  <Image
                    source={{ uri: analysisDraft.photoUri }}
                    style={styles.attachedPhotoThumb}
                    resizeMode="cover"
                    resizeMethod="resize"
                    accessibilityLabel="Foto terlampir"
                  />
                  <Text style={styles.attachedPhotoText}>Foto terlampir</Text>
                  <Pressable
                    style={styles.removePhotoBtn}
                    onPress={removeDraftPhoto}
                    accessibilityLabel="Hapus foto"
                    accessibilityRole="button"
                  >
                    <Trash2 size={18} color={colors.danger} strokeWidth={2} />
                  </Pressable>
                </View>
              ) : null}
            </Card>
          )}

          <Text style={styles.listTitle}>
            {debouncedSearch.length >= 2 ? 'Hasil Pencarian' : 'Produk Populer'}
          </Text>

          {productList.map((p) => (
            <Pressable
              key={p.slug}
              style={[styles.productItem, selectedSlug === p.slug && styles.productItemSelected]}
              onPress={() => updateAnalysisDraft({ selectedProductSlug: p.slug })}
              accessibilityLabel={p.name}
              accessibilityRole="radio"
            >
              <View style={{ flex: 1 }}>
                <Text style={styles.productName}>{p.name}</Text>
                <Badge label={p.category} variant="neutral" style={{ marginTop: 4 }} />
              </View>
              <ChevronRight size={18} color={selectedSlug === p.slug ? colors.primary : colors.textSubtle} strokeWidth={2} />
            </Pressable>
          ))}

          <View style={{ height: spacing.lg }} />
          <Button label="Mulai Analisis" onPress={handleStart} fullWidth disabled={!selectedSlug} />
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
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
  headerTitle: {
    fontSize: typography.sizes.h2,
    fontFamily: typography.fontFamilySemiBold,
    color: colors.text,
  },
  content: { padding: spacing.lg, paddingBottom: spacing.xxxl },
  capitalCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  capitalRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  capitalLabel: {
    fontSize: typography.sizes.bodySmall,
    fontFamily: typography.fontFamily,
    color: colors.textMuted,
  },
  capitalValue: {
    flex: 1,
    fontSize: typography.sizes.bodySmall,
    fontFamily: typography.fontFamilySemiBold,
    color: colors.text,
  },
  editText: {
    fontSize: typography.sizes.caption,
    fontFamily: typography.fontFamilySemiBold,
    color: colors.primary,
  },
  draftStatusBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.accentSoft,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.small,
    marginBottom: spacing.md,
  },
  draftStatusLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    flex: 1,
  },
  draftStatusText: {
    fontSize: typography.sizes.caption,
    fontFamily: typography.fontFamilyMedium,
    color: colors.text,
  },
  resetDraftBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing.xs,
    paddingVertical: 2,
  },
  resetDraftText: {
    fontSize: typography.sizes.caption,
    fontFamily: typography.fontFamilyMedium,
    color: colors.textMuted,
  },
  selectedProductCard: {
    borderColor: colors.primary,
    marginBottom: spacing.sm,
    gap: spacing.sm,
  },
  selectedProductHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  selectedProductMeta: {
    flex: 1,
  },
  selectedProductLabel: {
    fontSize: typography.sizes.caption,
    fontFamily: typography.fontFamilyMedium,
    color: colors.primary,
    marginBottom: 2,
  },
  selectedProductName: {
    fontSize: typography.sizes.bodySmall,
    fontFamily: typography.fontFamilySemiBold,
    color: colors.text,
  },
  attachedPhotoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  attachedPhotoRowWithBorder: {
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  attachedPhotoThumb: {
    width: 48,
    height: 48,
    borderRadius: radius.small,
    backgroundColor: colors.border,
  },
  attachedPhotoText: {
    flex: 1,
    fontSize: typography.sizes.bodySmall,
    fontFamily: typography.fontFamilyMedium,
    color: colors.text,
  },
  removePhotoBtn: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listTitle: {
    fontSize: typography.sizes.h3,
    fontFamily: typography.fontFamilySemiBold,
    color: colors.text,
    marginTop: spacing.md,
    marginBottom: spacing.sm,
  },
  productItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.sm,
    gap: spacing.md,
  },
  productItemSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.primarySoft,
  },
  productName: {
    fontSize: typography.sizes.bodySmall,
    fontFamily: typography.fontFamilySemiBold,
    color: colors.text,
  },
});
