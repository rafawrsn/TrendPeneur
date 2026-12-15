import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  FlatList,
  Pressable,
  ActivityIndicator,
} from 'react-native';
import { useRouter, type Href } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { Bell, Search, Sparkles, Camera, Wallet } from 'lucide-react-native';
import { colors, typography, spacing, radius } from '@/src/theme/tokens';
import { getService, type TrendingProduct } from '@/src/api';
import { useSessionStore } from '@/src/stores/session';
import { useUiStore } from '@/src/stores/ui';
import { ProductCard } from '@/src/components/features/ProductCard';
import { Chip } from '@/src/components/ui/Chip';
import { SkeletonCard } from '@/src/components/ui/Skeleton';
import { ErrorState } from '@/src/components/ui/ErrorState';
import { CATEGORIES, ALL_CATEGORY_SLUG } from '@/src/mock/categories';
import { getCapitalBandLabel } from '@/src/config/constants';
import { formatRupiahShort } from '@/src/utils/format';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const PAGE_SIZE = 10;

export default function HomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const user = useSessionStore((s) => s.user);
  const capitalBudget = useSessionStore((s) => s.capitalBudget);
  const selectedCategory = useUiStore((s) => s.lastSelectedCategory);
  const setSelectedCategory = useUiStore((s) => s.setLastSelectedCategory);
  const [refreshing, setRefreshing] = useState(false);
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

  const capitalDisplay = useMemo(
    () => (capitalBudget ? formatRupiahShort(capitalBudget) : getCapitalBandLabel(user?.capitalBand)),
    [capitalBudget, user?.capitalBand],
  );

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['trending', selectedCategory],
    queryFn: ({ signal }) =>
      getService().getTrendingProducts(
        selectedCategory === ALL_CATEGORY_SLUG ? undefined : selectedCategory,
        50,
        signal,
      ),
    staleTime: 5 * 60 * 1000,
  });

  // Memoize sorted product list to avoid recalculations on unrelated state changes
  const allProducts = useMemo(() => {
    if (!data) return [];
    return [...data].sort((a, b) => b.momentum - a.momentum);
  }, [data]);

  // Client-side pagination slice (PAGE_SIZE = 10)
  const paginatedData = useMemo(
    () => allProducts.slice(0, visibleCount),
    [allProducts, visibleCount],
  );

  const hasMore = paginatedData.length < allProducts.length;

  const handleSelectCategory = useCallback(
    (categorySlug: string) => {
      if (loadMoreTimerRef.current) {
        clearTimeout(loadMoreTimerRef.current);
        loadMoreTimerRef.current = null;
      }
      setIsLoadingMore(false);
      setVisibleCount(PAGE_SIZE);
      setSelectedCategory(categorySlug);
    },
    [setSelectedCategory],
  );

  const handleSelectProduct = useCallback(
    (slug: string) => {
      router.push(`/product/${slug}` as Href);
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

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    setVisibleCount(PAGE_SIZE);
    await refetch();
    if (isMountedRef.current) {
      setRefreshing(false);
    }
  }, [refetch]);

  const keyExtractor = useCallback((item: TrendingProduct) => item.product.slug, []);

  const renderItem = useCallback(
    ({ item }: { item: TrendingProduct }) => (
      <ProductCard item={item} onSelect={handleSelectProduct} />
    ),
    [handleSelectProduct],
  );

  const listHeader = useMemo(
    () => (
      <View style={styles.sectionHeader}>
        {user && (
          <View style={styles.profileStrip}>
            <Text style={styles.profileGreeting} numberOfLines={1}>
              Halo, <Text style={styles.profileGreetingBold}>{user.name}</Text>
            </Text>
            <Pressable
              style={styles.capitalPill}
              onPress={() => router.push('/profile/capital')}
              accessibilityLabel="Ubah modal usaha"
              accessibilityRole="button"
            >
              <Wallet size={13} color={colors.primary} strokeWidth={2} />
              <Text style={styles.capitalPillText}>Modal: {capitalDisplay}</Text>
            </Pressable>
          </View>
        )}
        <Text style={styles.sectionTitle}>Sedang Naik</Text>
        {!user && (
          <Pressable
            style={styles.guestBanner}
            onPress={() => router.push('/auth/login')}
          >
            <Sparkles size={16} color={colors.primary} strokeWidth={2} />
            <Text style={styles.guestBannerText}>Buka AI Analyst untuk prediksi 5-10 tahun</Text>
          </Pressable>
        )}
      </View>
    ),
    [user, capitalDisplay, router],
  );

  const listFooter = useMemo(() => {
    if (!isLoadingMore && !hasMore) return undefined;
    if (!isLoadingMore) return <View style={styles.footerSpacer} />;
    return (
      <View style={styles.footerLoader}>
        <ActivityIndicator size="small" color={colors.primary} />
        <Text style={styles.footerText}>Memuat produk lainnya...</Text>
      </View>
    );
  }, [isLoadingMore, hasMore]);

  return (
    <View style={styles.container}>
      <View style={[styles.header, { paddingTop: insets.top + spacing.md }]}>
        <View style={styles.headerRow}>
          <Text style={styles.appName}>TrendPreneur</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
            <Pressable
              onPress={() => router.push('/camera')}
              accessibilityLabel="Buka Sensor Kamera"
              accessibilityRole="button"
            >
              <Camera size={22} color={colors.text} strokeWidth={2} />
            </Pressable>
            {user ? (
              <Pressable onPress={() => router.push('/notifications')} accessibilityLabel="Notifikasi" accessibilityRole="button">
                <Bell size={22} color={colors.text} strokeWidth={2} />
              </Pressable>
            ) : (
              <Pressable onPress={() => router.push('/auth/login')} accessibilityLabel="Masuk" accessibilityRole="button">
                <Text style={styles.loginText}>Masuk</Text>
              </Pressable>
            )}
          </View>
        </View>

        <Pressable
          style={styles.searchBar}
          onPress={() => router.push('/search')}
          accessibilityLabel="Cari produk" accessibilityRole="button"
        >
          <Search size={18} color={colors.textSubtle} strokeWidth={2} />
          <Text style={styles.searchPlaceholder}>Cari produk, mis. kopi susu, thrift...</Text>
        </Pressable>
      </View>

      {/* Category chips – fixed height, never clipped */}
      <View style={styles.categoriesWrapper}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.categoriesRow}
          contentContainerStyle={styles.categoriesContent}
        >
          <Chip
            label="Semua"
            selected={selectedCategory === ALL_CATEGORY_SLUG}
            onPress={() => handleSelectCategory(ALL_CATEGORY_SLUG)}
          />
          {CATEGORIES.map((cat) => (
            <Chip
              key={cat.slug}
              label={cat.name}
              selected={selectedCategory === cat.slug}
              onPress={() => handleSelectCategory(cat.slug)}
            />
          ))}
        </ScrollView>
      </View>

      {/* Product list – takes all remaining vertical space */}
      <View style={styles.listWrapper}>
        <FlatList
          data={paginatedData}
          keyExtractor={keyExtractor}
          renderItem={renderItem}
          contentContainerStyle={{ paddingHorizontal: spacing.lg, paddingBottom: spacing.xxxl }}
          ListHeaderComponent={listHeader}
          ListFooterComponent={listFooter}
          ListEmptyComponent={
            !isLoading && !isError ? (
              <View style={styles.emptyContainer}>
                <Text style={styles.emptyText}>Belum ada produk di kategori ini.</Text>
              </View>
            ) : undefined
          }
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.primary]} />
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
            <ErrorState onRetry={() => refetch()} />
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  header: {
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  appName: {
    fontSize: typography.sizes.h1,
    fontFamily: typography.fontFamilyBold,
    color: colors.text,
  },
  loginText: {
    fontSize: typography.sizes.bodySmall,
    fontFamily: typography.fontFamilySemiBold,
    color: colors.primary,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.bg,
    borderRadius: radius.input,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.sm,
  },
  searchPlaceholder: {
    fontSize: typography.sizes.bodySmall,
    fontFamily: typography.fontFamily,
    color: colors.textSubtle,
  },
  categoriesWrapper: {
    flexShrink: 0,
    flexGrow: 0,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.surface,
  },
  categoriesRow: {
    flexGrow: 0,
  },
  categoriesContent: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    gap: spacing.sm,
    alignItems: 'center',
  },
  listWrapper: {
    flex: 1,
  },
  sectionHeader: {
    marginTop: spacing.md,
    marginBottom: spacing.md,
  },
  profileStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  profileGreeting: {
    fontSize: typography.sizes.bodySmall,
    fontFamily: typography.fontFamily,
    color: colors.textMuted,
    flex: 1,
  },
  profileGreetingBold: {
    fontFamily: typography.fontFamilySemiBold,
    color: colors.text,
  },
  capitalPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: colors.primarySoft,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
  capitalPillText: {
    fontSize: typography.sizes.caption,
    fontFamily: typography.fontFamilySemiBold,
    color: colors.primary,
  },
  sectionTitle: {
    fontSize: typography.sizes.h2,
    fontFamily: typography.fontFamilySemiBold,
    color: colors.text,
    marginBottom: spacing.sm,
  },
  guestBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primarySoft,
    borderRadius: radius.card,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    gap: spacing.xs,
  },
  guestBannerText: {
    fontSize: typography.sizes.caption,
    fontFamily: typography.fontFamilyMedium,
    color: colors.primary,
    flexShrink: 1,
  },
  loadingOverlay: {
    position: 'absolute',
    top: spacing.lg,
    left: spacing.lg,
    right: spacing.lg,
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: spacing.xxxl,
  },
  emptyText: {
    fontSize: typography.sizes.bodySmall,
    color: colors.textMuted,
  },
  footerSpacer: {
    height: spacing.md,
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
