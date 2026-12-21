import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useRouter, type Href } from 'expo-router';
import { ArrowLeft, Check, FolderOpen, ChevronRight } from 'lucide-react-native';
import { colors, typography, spacing, radius } from '@/src/theme/tokens';
import { Button } from '@/src/components/ui/Button';
import { Input } from '@/src/components/ui/Input';
import { Chip } from '@/src/components/ui/Chip';
import { useToast } from '@/src/components/ui/Toast';
import { useSessionStore } from '@/src/stores/session';
import { useRequireAuth } from '@/src/hooks/useRequireAuth';
import { getService, ApiError } from '@/src/api';
import {
  CAPITAL_BANDS,
  deriveCapitalBandFromBudget,
  getDefaultBudgetForBand,
} from '@/src/config/constants';
import { formatRupiah } from '@/src/utils/format';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function CapitalScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  useRequireAuth({ returnTo: '/profile/capital' });
  const user = useSessionStore((s) => s.user);
  const capitalBudget = useSessionStore((s) => s.capitalBudget);
  const updateProfile = useSessionStore((s) => s.updateProfile);

  const initialBudget = capitalBudget ?? getDefaultBudgetForBand(user?.capitalBand);

  const [capitalBand, setCapitalBand] = useState(user?.capitalBand ?? null);
  const [budgetText, setBudgetText] = useState(initialBudget ? String(initialBudget) : '');
  const [businessMode, setBusinessMode] = useState(user?.businessMode ?? null);
  const [timeCommitment, setTimeCommitment] = useState(user?.timeCommitment ?? null);
  const [experience, setExperience] = useState(user?.experience ?? null);
  const [loading, setLoading] = useState(false);

  const handleSelectBand = (bandKey: string, defaultBudget: number) => {
    setCapitalBand(bandKey);
    setBudgetText(String(defaultBudget));
  };

  const handleBudgetChange = (text: string) => {
    const digitsOnly = text.replace(/[^0-9]/g, '');
    setBudgetText(digitsOnly);
    const parsed = parseInt(digitsOnly, 10);
    if (!isNaN(parsed) && parsed > 0) {
      setCapitalBand(deriveCapitalBandFromBudget(parsed));
    }
  };

  const parsedBudgetNum = budgetText ? parseInt(budgetText, 10) : NaN;
  const resolvedBudget =
    !isNaN(parsedBudgetNum) && parsedBudgetNum > 0
      ? parsedBudgetNum
      : getDefaultBudgetForBand(capitalBand);

  const handleSave = async () => {
    if (!capitalBand) {
      toast.show('Pilih modal dulu.', 'error');
      return;
    }
    setLoading(true);
    try {
      await getService().updateCapital({
        capitalBand,
        businessMode: businessMode ?? undefined,
        timeCommitment: timeCommitment ?? undefined,
        experience: experience ?? undefined,
      });
      await updateProfile({
        capitalBand,
        capitalBudget: resolvedBudget,
        businessMode,
        timeCommitment,
        experience,
      });
      toast.show('Modal tersimpan & tersinkronisasi.', 'success');
      router.back();
    } catch (e) {
      if (e instanceof ApiError) toast.show(e.indonesianMessage, 'error');
      else toast.show('Gagal menyimpan. Coba lagi.', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} accessibilityLabel="Kembali" accessibilityRole="button">
          <ArrowLeft size={22} color={colors.text} strokeWidth={2} />
        </Pressable>
        <Text style={styles.headerTitle}>Modal & Konteks Usaha</Text>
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
          <Text style={styles.sectionTitle}>Nominal Target Modal Usaha (Rp)</Text>
          <Text style={styles.sectionDesc}>
            Masukkan nominal spesifik atau pilih kategori modal di bawah. Nilai ini langsung tersinkronisasi ke Beranda & AI Analyst.
          </Text>
          <Input
            label="Batas Modal (IDR)"
            value={budgetText}
            onChangeText={handleBudgetChange}
            placeholder="Contoh: 15000000"
            keyboardType="numeric"
            accessibilityLabel="Nominal batas modal usaha"
          />
          {resolvedBudget ? (
            <Text style={styles.budgetPreview}>Terformat: {formatRupiah(resolvedBudget)}</Text>
          ) : null}

          <Text style={styles.sectionTitle}>Modal yang Tersedia</Text>
          <Text style={styles.sectionDesc}>Pilih rentang modal yang kamu siapkan. Rekomendasi AI akan menyesuaikan.</Text>
          <View style={styles.bandsGrid}>
            {CAPITAL_BANDS.map((band) => (
              <Pressable
                key={band.key}
                style={[styles.bandCard, capitalBand === band.key && styles.bandCardSelected]}
                onPress={() => handleSelectBand(band.key, band.defaultBudget)}
                accessibilityLabel={band.label}
                accessibilityRole="radio"
              >
                {capitalBand === band.key && (
                  <View style={styles.checkIcon}>
                    <Check size={16} color="#FFFFFF" strokeWidth={2} />
                  </View>
                )}
                <Text style={[styles.bandLabel, capitalBand === band.key && styles.bandLabelSelected]}>
                  {band.label}
                </Text>
              </Pressable>
            ))}
          </View>

          <Text style={styles.sectionTitle}>Mode Usaha</Text>
          <View style={styles.chipsRow}>
            <Chip label="Online" selected={businessMode === 'online'} onPress={() => setBusinessMode('online')} />
            <Chip label="Offline" selected={businessMode === 'offline'} onPress={() => setBusinessMode('offline')} />
            <Chip label="Hybrid" selected={businessMode === 'hybrid'} onPress={() => setBusinessMode('hybrid')} />
          </View>

          <Text style={styles.sectionTitle}>Waktu</Text>
          <View style={styles.chipsRow}>
            <Chip label="Paruh waktu" selected={timeCommitment === 'paruh_waktu'} onPress={() => setTimeCommitment('paruh_waktu')} />
            <Chip label="Penuh waktu" selected={timeCommitment === 'penuh_waktu'} onPress={() => setTimeCommitment('penuh_waktu')} />
          </View>

          <Text style={styles.sectionTitle}>Pengalaman</Text>
          <View style={styles.chipsRow}>
            <Chip label="Pemula" selected={experience === 'pemula'} onPress={() => setExperience('pemula')} />
            <Chip label="Berpengalaman" selected={experience === 'berpengalaman'} onPress={() => setExperience('berpengalaman')} />
          </View>

          <View style={{ height: spacing.xl }} />
          <Button label="Simpan" onPress={handleSave} loading={loading} fullWidth />

          <Pressable
            style={styles.docsShortcut}
            onPress={() => router.push('/business-documents' as Href)}
            accessibilityLabel="Kelola Dokumen Bisnis"
            accessibilityRole="button"
          >
            <FolderOpen size={20} color={colors.primary} strokeWidth={2} />
            <View style={{ flex: 1 }}>
              <Text style={styles.docsShortcutTitle}>Dokumen Bisnis</Text>
              <Text style={styles.docsShortcutDesc}>
                Simpan & buka proposal, rencana usaha, atau file pendukung
              </Text>
            </View>
            <ChevronRight size={18} color={colors.textSubtle} strokeWidth={2} />
          </Pressable>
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
  sectionTitle: {
    fontSize: typography.sizes.h3,
    fontFamily: typography.fontFamilySemiBold,
    color: colors.text,
    marginTop: spacing.lg,
    marginBottom: spacing.xs,
  },
  sectionDesc: {
    fontSize: typography.sizes.caption,
    fontFamily: typography.fontFamily,
    color: colors.textMuted,
    marginBottom: spacing.md,
  },
  budgetPreview: {
    fontSize: typography.sizes.caption,
    fontFamily: typography.fontFamilySemiBold,
    color: colors.primary,
    marginTop: -spacing.xs,
    marginBottom: spacing.sm,
  },
  bandsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  bandCard: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.card,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    minHeight: 48,
    justifyContent: 'center',
    minWidth: '46%',
  },
  bandCardSelected: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  bandLabel: {
    fontSize: typography.sizes.bodySmall,
    fontFamily: typography.fontFamilySemiBold,
    color: colors.text,
  },
  bandLabelSelected: {
    color: '#FFFFFF',
  },
  checkIcon: {
    position: 'absolute',
    top: spacing.sm,
    right: spacing.sm,
  },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  docsShortcut: {
    marginTop: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    minHeight: 56,
  },
  docsShortcutTitle: {
    fontSize: typography.sizes.body,
    fontFamily: typography.fontFamilySemiBold,
    color: colors.text,
  },
  docsShortcutDesc: {
    fontSize: typography.sizes.caption,
    fontFamily: typography.fontFamily,
    color: colors.textMuted,
    marginTop: 2,
  },
});
