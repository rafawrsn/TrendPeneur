import React, { useState, useCallback, useMemo, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Pressable,
  Image,
  KeyboardAvoidingView,
  Platform,
  BackHandler,
} from 'react-native';
import { useRouter, useLocalSearchParams, type Href } from 'expo-router';
import { ArrowLeft, Check, ChevronRight } from 'lucide-react-native';
import { useQuery } from '@tanstack/react-query';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, typography, spacing, radius } from '@/src/theme/tokens';
import { Input } from '@/src/components/ui/Input';
import { Badge } from '@/src/components/ui/Badge';
import { Button } from '@/src/components/ui/Button';
import { EmptyState } from '@/src/components/ui/EmptyState';
import { ErrorState } from '@/src/components/ui/ErrorState';
import { SkeletonCard } from '@/src/components/ui/Skeleton';
import { useToast } from '@/src/components/ui/Toast';
import { getService, type Product } from '@/src/api';
import { CATEGORIES } from '@/src/mock/categories';
import { useDebounce } from '@/src/hooks/useDebounce';
import { useAuthStatus } from '@/src/hooks/useRequireAuth';
import { useUiStore } from '@/src/stores/ui';
import { persistCapturedPhoto } from '@/src/utils/photoStorage';

const CATEGORY_NAME_MAP: Record<string, string> = Object.fromEntries(
  CATEGORIES.map((c) => [c.slug, c.name]),
);

export default function CameraPickProductScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const params = useLocalSearchParams<{ photoUri?: string }>();
  const photoUri = typeof params.photoUri === 'string' && params.photoUri.length > 0 ? params.photoUri : null;

  const { isPremium } = useAuthStatus();
  const existingDraftPhotoUri = useUiStore((s) => s.analysisDraft.photoUri);
  const updateAnalysisDraft = useUiStore((s) => s.updateAnalysisDraft);

  const [query, setQuery] = useState('');
  const [selectedSlug, setSelectedSlug] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const debouncedQuery = useDebounce(query, 250);
  const isSearchMode = debouncedQuery.length >= 2;

  const isMountedRef = useRef(true);
  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const handleGoBack = useCallback(() => {
    if (isSubmitting) return;
    if (photoUri) {
      router.replace({
        pathname: '/camera',
        params: { photoUri },
      } as Href);
    } else {
      router.back();
    }
  }, [isSubmitting, photoUri, router]);

  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      handleGoBack();
      return true;
    });
    return () => {
      subscription.remove();
    };
  }, [handleGoBack]);

  const {
    data: searchResults,
    isLoading: isSearchLoading,
    isError: isSearchError,
    refetch: refetchSearch,
  } = useQuery({
    queryKey: ['photo-pick-search', debouncedQuery],
    queryFn: ({ signal }) => getService().searchProducts(debouncedQuery, undefined, signal),
    enabled: isSearchMode,
  });

  const {
    data: trendingResults,
    isLoading: isTrendingLoading,
    isError: isTrendingError,
    refetch: refetchTrending,
  } = useQuery({
    queryKey: ['photo-pick-trending'],
    queryFn: ({ signal }) => getService().getTrendingProducts(undefined, 20, signal),
    enabled: !isSearchMode,
  });

  const productList: Product[] = useMemo(() => {
    if (isSearchMode) {
      return searchResults ?? [];
    }
    return trendingResults?.map((t) => t.product) ?? [];
  }, [isSearchMode, searchResults, trendingResults]);

  const isLoading = isSearchMode ? isSearchLoading : isTrendingLoading;
  const isError = isSearchMode ? isSearchError : isTrendingError;

  const handleRetry = useCallback(() => {
    if (isSearchMode) {
      refetchSearch();
    } else {
      refetchTrending();
    }
  }, [isSearchMode, refetchSearch, refetchTrending]);

  const handleSelectProduct = useCallback(
    async (product: Product) => {
      if (!photoUri || isSubmitting) return;
      setSelectedSlug(product.slug);
      setIsSubmitting(true);

      try {
        const savedUri = await persistCapturedPhoto(photoUri, existingDraftPhotoUri);
        if (!isMountedRef.current) return;
        updateAnalysisDraft({
          selectedProductSlug: product.slug,
          productKeyword: '',
          photoUri: savedUri,
        });
        router.replace(`/analysis/new?productId=${encodeURIComponent(product.slug)}` as Href);
      } catch {
        if (isMountedRef.current) {
          setSelectedSlug(null);
          setIsSubmitting(false);
          toast.show('Gagal menyimpan foto. Silakan coba lagi.', 'error');
        }
      }
    },
    [photoUri, isSubmitting, existingDraftPhotoUri, updateAnalysisDraft, router, toast],
  );

  const handleSkip = useCallback(async () => {
    if (!photoUri || isSubmitting) return;
    setIsSubmitting(true);

    try {
      const savedUri = await persistCapturedPhoto(photoUri, existingDraftPhotoUri);
      if (!isMountedRef.current) return;
      updateAnalysisDraft({
        selectedProductSlug: null,
        productKeyword: '',
        photoUri: savedUri,
      });
      router.replace('/analysis/new' as Href);
    } catch {
      if (isMountedRef.current) {
        setIsSubmitting(false);
        toast.show('Gagal menyimpan foto. Silakan coba lagi.', 'error');
      }
    }
  }, [photoUri, isSubmitting, existingDraftPhotoUri, updateAnalysisDraft, router, toast]);

  const keyExtractor = useCallback((item: Product) => item.slug, []);

  const renderItem = useCallback(
    ({ item }: { item: Product }) => {
      const isSelected = selectedSlug === item.slug;
      const catLabel = CATEGORY_NAME_MAP[item.category] ?? item.category;

      return (
        <Pressable
          style={[styles.productItem, isSelected && styles.productItemSelected]}
          onPress={() => handleSelectProduct(item)}
          disabled={isSubmitting}
          accessibilityLabel={item.name}
          accessibilityRole="radio"
          accessibilityState={{ selected: isSelected }}
        >
          <View style={styles.productInfo}>
            <Text style={styles.productName}>{item.name}</Text>
            <Badge label={catLabel} variant="neutral" style={styles.categoryBadge} />
          </View>
          {isSelected ? (
            <Check size={20} color={colors.primary} strokeWidth={2.5} />
          ) : (
            <ChevronRight size={18} color={colors.textSubtle} strokeWidth={2} />
          )}
        </Pressable>
      );
    },
    [selectedSlug, isSubmitting, handleSelectProduct],
  );

  if (!photoUri) {
    return (
      <View style={[styles.container, { paddingTop: insets.top }]}>
        <View style={styles.header}>
          <Pressable
            style={styles.backButton}
            onPress={() => router.back()}
            accessibilityLabel="Kembali"
            accessibilityRole="button"
          >
            <ArrowLeft size={22} color={colors.text} strokeWidth={2} />
          </Pressable>
          <Text style={styles.headerTitle}>Produk apa ini?</Text>
        </View>
        <View style={styles.missingWrap}>
          <EmptyState
            title="Foto tidak ditemukan"
            message="Silakan ambil foto terlebih dahulu dari kamera."
            actionLabel="Kembali"
            onAction={() => router.back()}
          />
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Pressable
          style={styles.backButton}
          onPress={handleGoBack}
          disabled={isSubmitting}
          accessibilityLabel="Kembali"
          accessibilityRole="button"
        >
          <ArrowLeft size={22} color={colors.text} strokeWidth={2} />
        </Pressable>
        <Text style={styles.headerTitle}>Produk apa ini?</Text>
      </View>

      <KeyboardAvoidingView
        style={styles.flexOne}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <View style={styles.topSection}>
          <View style={styles.photoRow}>
            <Image
              source={{ uri: photoUri }}
              style={styles.thumbnail}
              resizeMode="cover"
              resizeMethod="resize"
              accessibilityLabel="Thumbnail foto produk"
            />
            <Text style={styles.photoCaption}>
              Pilih produk yang sesuai dengan foto ini.
            </Text>
          </View>

          <Input
            value={query}
            onChangeText={setQuery}
            placeholder="Cari produk, mis. kopi susu, matcha..."
            accessibilityLabel="Cari produk"
          />

          <Text style={styles.listTitle}>
            {isSearchMode ? 'Hasil Pencarian' : 'Produk Populer'}
          </Text>
        </View>

        <View style={styles.listWrapper}>
          {isLoading ? (
            <View style={styles.stateContainer}>
              {[1, 2, 3].map((i) => (
                <SkeletonCard key={i} />
              ))}
            </View>
          ) : isError ? (
            <ErrorState onRetry={handleRetry} />
          ) : (
            <FlatList
              data={productList}
              keyExtractor={keyExtractor}
              renderItem={renderItem}
              contentContainerStyle={styles.listContent}
              ListEmptyComponent={
                <EmptyState title="Produk tidak ditemukan" />
              }
              keyboardShouldPersistTaps="handled"
              initialNumToRender={8}
              maxToRenderPerBatch={6}
              windowSize={5}
              showsVerticalScrollIndicator={false}
            />
          )}
        </View>

        <View
          style={[
            styles.bottomFooter,
            { paddingBottom: Math.max(spacing.lg, insets.bottom + spacing.md) },
          ]}
        >
          {!isPremium && (
            <Text style={styles.premiumNote}>Analisis AI khusus Premium</Text>
          )}
          <Button
            label="Lewati"
            variant="secondary"
            onPress={handleSkip}
            loading={isSubmitting && !selectedSlug}
            disabled={isSubmitting}
            fullWidth
            accessibilityLabel="Lewati"
          />
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  flexOne: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  backButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: typography.sizes.h2,
    fontFamily: typography.fontFamilySemiBold,
    color: colors.text,
  },
  missingWrap: {
    flex: 1,
    justifyContent: 'center',
  },
  topSection: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
  },
  photoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.surface,
    padding: spacing.md,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.md,
  },
  thumbnail: {
    width: 56,
    height: 56,
    borderRadius: radius.small,
    backgroundColor: colors.border,
  },
  photoCaption: {
    flex: 1,
    fontSize: typography.sizes.bodySmall,
    fontFamily: typography.fontFamilyMedium,
    color: colors.text,
    lineHeight: 20,
  },
  listTitle: {
    fontSize: typography.sizes.h3,
    fontFamily: typography.fontFamilySemiBold,
    color: colors.text,
    marginBottom: spacing.sm,
  },
  listWrapper: {
    flex: 1,
  },
  stateContainer: {
    paddingHorizontal: spacing.lg,
  },
  listContent: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.lg,
  },
  productItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    minHeight: 44,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.sm,
    gap: spacing.md,
  },
  productItemSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.primarySoft,
  },
  productInfo: {
    flex: 1,
  },
  productName: {
    fontSize: typography.sizes.bodySmall,
    fontFamily: typography.fontFamilySemiBold,
    color: colors.text,
  },
  categoryBadge: {
    marginTop: spacing.xs,
  },
  bottomFooter: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    gap: spacing.xs,
  },
  premiumNote: {
    fontSize: typography.sizes.caption,
    fontFamily: typography.fontFamily,
    color: colors.textMuted,
    textAlign: 'center',
  },
});
