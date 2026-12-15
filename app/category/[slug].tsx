import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { View, Text, StyleSheet, FlatList, Pressable, ActivityIndicator } from 'react-native';
import { useRouter, useLocalSearchParams, type Href } from 'expo-router';
import { ArrowLeft } from 'lucide-react-native';
import { colors, typography, spacing } from '@/src/theme/tokens';
import { useQuery } from '@tanstack/react-query';
import { getService, type TrendingProduct } from '@/src/api';
import { ProductCard } from '@/src/components/features/ProductCard';
import { CATEGORIES } from '@/src/mock/categories';
import { SkeletonCard } from '@/src/components/ui/Skeleton';
import { ErrorState } from '@/src/components/ui/ErrorState';
import { EmptyState } from '@/src/components/ui/EmptyState';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const PAGE_SIZE = 10;

export default function CategoryScreen() {
  const router = useRouter();
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const insets = useSafeAreaInsets();

  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const loadMoreTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (loadMoreTimerRef.current) {
        clearTimeout(loadMoreTimerRef.current);
      }
    };
  }, []);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['trending', slug],
    queryFn: ({ signal }) => getService().getTrendingProducts(slug, 50, signal),
  });

  const catName = useMemo(
    () => CATEGORIES.find((c) => c.slug === slug)?.name ?? slug,
    [slug],
  );

  const sortedProducts = useMemo(() => {
    if (!data) return [];
    return [...data].sort((a, b) => b.momentum - a.momentum);
  }, [data]);

  const paginatedData = useMemo(
    () => sortedProducts.slice(0, visibleCount),
    [sortedProducts, visibleCount],
  );

  const hasMore = paginatedData.length < sortedProducts.length;

  const handleBack = useCallback(() => {
    router.back();
  }, [router]);

  const handleSelectProduct = useCallback(
    (productSlug: string) => {
      router.push(`/product/${productSlug}` as Href);
    },
    [router],
  );

  const handleLoadMore = useCallback(() => {
    if (!hasMore || isLoadingMore || isLoading) return;
    setIsLoadingMore(true);
    if (loadMoreTimerRef.current) {
      clearTimeout(loadMoreTimerRef.current);
    }
    loadMoreTimerRef.current = setTimeout(() => {
      if (!isMountedRef.current) return;
      setVisibleCount((prev) => prev + PAGE_SIZE);
      setIsLoadingMore(false);
    }, 150);
  }, [hasMore, isLoadingMore, isLoading]);

  const handleRetry = useCallback(() => {
    refetch();
  }, [refetch]);

  const keyExtractor = useCallback((item: TrendingProduct) => item.product.slug, []);

  const renderItem = useCallback(
    ({ item }: { item: TrendingProduct }) => (
      <ProductCard item={item} onSelect={handleSelectProduct} />
    ),
    [handleSelectProduct],
  );

  const listFooter = useMemo(() => {
    if (!isLoadingMore) return undefined;
    return (
      <View style={styles.footerLoader}>
        <ActivityIndicator size="small" color={colors.primary} />
        <Text style={styles.footerText}>Memuat produk lainnya...</Text>
      </View>
    );
  }, [isLoadingMore]);

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Pressable onPress={handleBack} accessibilityLabel="Kembali" accessibilityRole="button">
          <ArrowLeft size={22} color={colors.text} strokeWidth={2} />
        </Pressable>
        <Text style={styles.headerTitle}>{catName}</Text>
      </View>

      <FlatList
        data={paginatedData}
        keyExtractor={keyExtractor}
        renderItem={renderItem}
        contentContainerStyle={{ paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: spacing.xxxl }}
        ListFooterComponent={listFooter}
        ListEmptyComponent={
          !isLoading && !isError ? (
            <EmptyState title="Belum ada produk" message="Tidak ada produk di kategori ini saat ini." />
          ) : undefined
        }
        onEndReached={handleLoadMore}
        onEndReachedThreshold={0.4}
        initialNumToRender={8}
        maxToRenderPerBatch={6}
        windowSize={5}
        removeClippedSubviews={true}
        showsVerticalScrollIndicator={false}
      />

      {isLoading && (
        <View style={styles.loadingOverlay}>
          {[1, 2, 3].map((i) => <SkeletonCard key={i} />)}
        </View>
      )}

      {isError && !isLoading && (
        <View style={styles.loadingOverlay}>
          <ErrorState onRetry={handleRetry} />
        </View>
      )}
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
    flex: 1,
  },
  loadingOverlay: {
    position: 'absolute',
    top: 80,
    left: spacing.lg,
    right: spacing.lg,
  },
  footerLoader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.lg,
  },
  footerText: {
    fontSize: typography.sizes.caption,
    fontFamily: typography.fontFamilyMedium,
    color: colors.textMuted,
  },
});
