import React, { useCallback, useEffect, useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable } from 'react-native';
import { useRouter, type Href } from 'expo-router';
import { Sparkles, Lock, Clock, ChevronRight, History, Wallet, FileEdit, FolderOpen } from 'lucide-react-native';
import { colors, typography, spacing, radius, shadows } from '@/src/theme/tokens';
import { useSessionStore } from '@/src/stores/session';
import { useUiStore, hasNonEmptyDraft } from '@/src/stores/ui';
import { useBusinessDocumentsStore } from '@/src/stores/documents';
import { Button } from '@/src/components/ui/Button';
import { Card } from '@/src/components/ui/Card';
import { Badge } from '@/src/components/ui/Badge';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useQuery } from '@tanstack/react-query';
import { getService } from '@/src/api';
import { getCapitalBandLabel } from '@/src/config/constants';
import { formatRupiah } from '@/src/utils/format';

export default function AnalystTabScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const user = useSessionStore((s) => s.user);
  const capitalBudget = useSessionStore((s) => s.capitalBudget);
  const analysisDraft = useUiStore((s) => s.analysisDraft);
  const documents = useBusinessDocumentsStore((s) => s.documents);
  const hydrateDocuments = useBusinessDocumentsStore((s) => s.hydrate);

  useEffect(() => {
    hydrateDocuments();
  }, [hydrateDocuments]);

  const capitalDisplay = useMemo(
    () =>
      capitalBudget
        ? `${formatRupiah(capitalBudget)} (${getCapitalBandLabel(user?.capitalBand)})`
        : getCapitalBandLabel(user?.capitalBand),
    [capitalBudget, user?.capitalBand],
  );

  const draftActive = useMemo(() => hasNonEmptyDraft(analysisDraft), [analysisDraft]);

  const { data: quota } = useQuery({
    queryKey: ['ai-quota'],
    queryFn: ({ signal }) => getService().getAiQuota(signal),
    enabled: !!user?.isPremium,
  });

  const { data: analyses } = useQuery({
    queryKey: ['analyses'],
    queryFn: ({ signal }) => getService().getAnalyses(signal),
    enabled: !!user?.isPremium,
  });

  const recentAnalyses = useMemo(() => (analyses ? analyses.slice(0, 5) : []), [analyses]);

  const handleOpenNewAnalysis = useCallback(() => {
    router.push('/analysis/new');
  }, [router]);

  const handleOpenCapital = useCallback(() => {
    router.push('/profile/capital');
  }, [router]);

  const handleOpenHistory = useCallback(() => {
    router.push('/analysis/history');
  }, [router]);

  const handleOpenDocuments = useCallback(() => {
    router.push('/business-documents' as Href);
  }, [router]);

  const handleOpenAnalysis = useCallback(
    (id: string) => {
      router.push(`/analysis/${id}` as Href);
    },
    [router],
  );

  if (!user) {
    return (
      <View style={[styles.container, { paddingTop: insets.top }]}>
        <ScrollView contentContainerStyle={styles.guestContent}>
          <View style={styles.iconCircle}>
            <Sparkles size={48} color={colors.primary} strokeWidth={2} />
          </View>
          <Text style={styles.guestTitle}>AI Analyst</Text>
          <Text style={styles.guestDesc}>
            Dapatkan prediksi ketahanan produk 5-10 tahun ke depan, sesuai dengan modalmu. Masuk untuk melanjutkan.
          </Text>
          <View style={styles.guestButtons}>
            <Button label="Masuk" onPress={() => router.push('/auth/login')} fullWidth />
            <View style={{ height: spacing.sm }} />
            <Button label="Daftar" onPress={() => router.push('/auth/register')} variant="secondary" fullWidth />
          </View>
        </ScrollView>
      </View>
    );
  }

  if (!user.isPremium) {
    return (
      <View style={[styles.container, { paddingTop: insets.top }]}>
        <ScrollView contentContainerStyle={styles.guestContent}>
          <View style={styles.iconCircle}>
            <Lock size={48} color={colors.primary} strokeWidth={2} />
          </View>
          <Text style={styles.guestTitle}>Buka AI Analyst</Text>
          <Text style={styles.guestDesc}>
            Halo {user.name}, AI Analyst memberikan analisis ketahanan produk 5-10 tahun sesuai modalmu ({capitalDisplay}). Upgrade ke Premium untuk mengakses.
          </Text>
          <View style={styles.guestButtons}>
            <Button label="Upgrade ke Premium" onPress={() => router.push('/premium/paywall')} fullWidth />
          </View>
        </ScrollView>
      </View>
    );
  }

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <ScrollView contentContainerStyle={styles.premiumContent}>
        <Text style={styles.pageTitle}>AI Analyst</Text>

        {/* Synced Profile & Capital Summary */}
        <Card style={styles.profileSyncCard}>
          <View style={styles.profileSyncRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.profileSyncName}>{user.name}</Text>
              <View style={styles.profileSyncCapitalRow}>
                <Wallet size={14} color={colors.primary} strokeWidth={2} />
                <Text style={styles.profileSyncCapital}>Modal: {capitalDisplay}</Text>
              </View>
            </View>
            <Pressable
              onPress={handleOpenCapital}
              accessibilityLabel="Ubah modal usaha"
              accessibilityRole="button"
            >
              <Text style={styles.editCapitalLink}>Ubah</Text>
            </Pressable>
          </View>
        </Card>

        <Card style={styles.quotaCard}>
          <View style={styles.quotaRow}>
            <Clock size={18} color={colors.primary} strokeWidth={2} />
            <Text style={styles.quotaLabel}>Sisa analisis hari ini</Text>
            <Text style={styles.quotaValue}>{quota?.remaining ?? '-'}</Text>
          </View>
        </Card>

        {draftActive && (
          <Pressable
            style={styles.draftBanner}
            onPress={handleOpenNewAnalysis}
            accessibilityLabel="Lanjutkan draf analisis"
            accessibilityRole="button"
          >
            <View style={styles.draftBannerLeft}>
              <FileEdit size={20} color={colors.primary} strokeWidth={2} />
              <View style={{ flex: 1 }}>
                <Text style={styles.draftBannerTitle}>Draf Analisis Tersimpan</Text>
                <Text style={styles.draftBannerDesc} numberOfLines={1}>
                  {analysisDraft.productKeyword || analysisDraft.selectedProductSlug || 'Produk belum dipilih'}
                  {analysisDraft.notes ? ` • ${analysisDraft.notes}` : ''}
                </Text>
              </View>
            </View>
            <Text style={styles.draftContinueText}>Lanjutkan</Text>
          </Pressable>
        )}

        <Pressable
          style={styles.newAnalysisCard}
          onPress={handleOpenNewAnalysis}
          accessibilityLabel="Mulai analisis baru" accessibilityRole="button"
        >
          <View style={styles.newAnalysisLeft}>
            <Sparkles size={24} color={colors.primary} strokeWidth={2} />
            <View>
              <Text style={styles.newAnalysisTitle}>Analisis Produk Baru</Text>
              <Text style={styles.newAnalysisDesc}>Pilih produk untuk dianalisis</Text>
            </View>
          </View>
          <ChevronRight size={20} color={colors.textSubtle} strokeWidth={2} />
        </Pressable>

        <Pressable
          style={styles.newAnalysisCard}
          onPress={handleOpenDocuments}
          accessibilityLabel="Dokumen Bisnis"
          accessibilityRole="button"
        >
          <View style={styles.newAnalysisLeft}>
            <FolderOpen size={24} color={colors.primary} strokeWidth={2} />
            <View>
              <Text style={styles.newAnalysisTitle}>Dokumen Bisnis</Text>
              <Text style={styles.newAnalysisDesc}>
                {documents.length > 0
                  ? `${documents.length} dokumen usaha tersimpan`
                  : 'Simpan proposal, laporan & lampiran usaha'}
              </Text>
            </View>
          </View>
          <ChevronRight size={20} color={colors.textSubtle} strokeWidth={2} />
        </Pressable>

        <View style={styles.recentHeader}>
          <Text style={styles.recentTitle}>Analisis Terakhir</Text>
          <Pressable onPress={handleOpenHistory}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <History size={16} color={colors.primary} strokeWidth={2} />
              <Text style={styles.seeAllText}>Riwayat</Text>
            </View>
          </Pressable>
        </View>

        {recentAnalyses.length > 0 ? (
          recentAnalyses.map((a) => (
            <Pressable
              key={a.id}
              onPress={() => handleOpenAnalysis(a.id)}
              style={styles.analysisItem}
            >
              <View style={{ flex: 1 }}>
                <Text style={styles.analysisProduct}>{a.productName}</Text>
                <Text style={styles.analysisDate}>Modal: {a.capitalLabel}</Text>
              </View>
              {a.result && (
                <Badge
                  label={String(a.result.resilienceScore)}
                  variant={a.result.resilienceScore >= 60 ? 'success' : a.result.resilienceScore >= 40 ? 'warning' : 'danger'}
                />
              )}
            </Pressable>
          ))
        ) : (
          <Card>
            <Text style={styles.emptyText}>Belum ada analisis. Mulai analisis produk pertamamu!</Text>
          </Card>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  guestContent: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
  },
  iconCircle: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xl,
  },
  guestTitle: {
    fontSize: typography.sizes.display,
    fontFamily: typography.fontFamilyBold,
    color: colors.text,
    marginBottom: spacing.md,
  },
  guestDesc: {
    fontSize: typography.sizes.body,
    fontFamily: typography.fontFamily,
    color: colors.textMuted,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: spacing.xxl,
  },
  guestButtons: { width: '100%', maxWidth: 300 },
  premiumContent: {
    padding: spacing.lg,
    paddingBottom: spacing.xxxl,
  },
  pageTitle: {
    fontSize: typography.sizes.h1,
    fontFamily: typography.fontFamilyBold,
    color: colors.text,
    marginBottom: spacing.lg,
  },
  profileSyncCard: {
    marginBottom: spacing.md,
  },
  profileSyncRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  profileSyncName: {
    fontSize: typography.sizes.h3,
    fontFamily: typography.fontFamilySemiBold,
    color: colors.text,
  },
  profileSyncCapitalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginTop: 2,
  },
  profileSyncCapital: {
    fontSize: typography.sizes.caption,
    fontFamily: typography.fontFamilyMedium,
    color: colors.textMuted,
  },
  editCapitalLink: {
    fontSize: typography.sizes.caption,
    fontFamily: typography.fontFamilySemiBold,
    color: colors.primary,
  },
  draftBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.primarySoft,
    borderRadius: radius.card,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.primary,
    marginBottom: spacing.md,
    gap: spacing.sm,
  },
  draftBannerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    flex: 1,
  },
  draftBannerTitle: {
    fontSize: typography.sizes.bodySmall,
    fontFamily: typography.fontFamilySemiBold,
    color: colors.primary,
  },
  draftBannerDesc: {
    fontSize: typography.sizes.caption,
    fontFamily: typography.fontFamily,
    color: colors.textMuted,
  },
  draftContinueText: {
    fontSize: typography.sizes.caption,
    fontFamily: typography.fontFamilySemiBold,
    color: colors.primary,
  },
  quotaCard: {
    marginBottom: spacing.md,
  },
  quotaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  quotaLabel: {
    fontSize: typography.sizes.body,
    fontFamily: typography.fontFamily,
    color: colors.textMuted,
    flex: 1,
  },
  quotaValue: {
    fontSize: typography.sizes.h2,
    fontFamily: typography.fontFamilyBold,
    color: colors.primary,
  },
  newAnalysisCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.primary,
    marginBottom: spacing.xl,
    ...shadows.small,
  },
  newAnalysisLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  newAnalysisTitle: {
    fontSize: typography.sizes.h3,
    fontFamily: typography.fontFamilySemiBold,
    color: colors.text,
  },
  newAnalysisDesc: {
    fontSize: typography.sizes.caption,
    fontFamily: typography.fontFamily,
    color: colors.textMuted,
  },
  recentHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  recentTitle: {
    fontSize: typography.sizes.h2,
    fontFamily: typography.fontFamilySemiBold,
    color: colors.text,
  },
  seeAllText: {
    fontSize: typography.sizes.bodySmall,
    fontFamily: typography.fontFamilyMedium,
    color: colors.primary,
  },
  analysisItem: {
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
  analysisProduct: {
    fontSize: typography.sizes.bodySmall,
    fontFamily: typography.fontFamilySemiBold,
    color: colors.text,
  },
  analysisDate: {
    fontSize: typography.sizes.caption,
    fontFamily: typography.fontFamily,
    color: colors.textMuted,
    marginTop: 2,
  },
  emptyText: {
    fontSize: typography.sizes.bodySmall,
    fontFamily: typography.fontFamily,
    color: colors.textMuted,
    textAlign: 'center',
  },
});
