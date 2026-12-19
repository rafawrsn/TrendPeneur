import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import {
  Wallet,
  CreditCard,
  History,
  Bell,
  Settings,
  HelpCircle,
  FileText,
  LogOut,
  ChevronRight,
  User as UserIcon,
  Camera,
<<<<<<< HEAD
  Edit3,
  Activity,
  RotateCcw,
=======
  FolderOpen,
>>>>>>> e6e3b58 (adding expo device access)
} from 'lucide-react-native';
import { colors, typography, spacing, radius } from '@/src/theme/tokens';
import { useSessionStore } from '@/src/stores/session';
import { useUiStore } from '@/src/stores/ui';
import { Button } from '@/src/components/ui/Button';
import { Badge } from '@/src/components/ui/Badge';
import { Card } from '@/src/components/ui/Card';
import { Input } from '@/src/components/ui/Input';
import { Sheet } from '@/src/components/ui/Sheet';
import { useToast } from '@/src/components/ui/Toast';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { formatDateId, formatRupiah } from '@/src/utils/format';
import { getCapitalBandLabel, getDefaultBudgetForBand } from '@/src/config/constants';

function formatTimeShort(iso: string | null): string {
  if (!iso) return '-';
  const d = new Date(iso);
  const hh = d.getHours().toString().padStart(2, '0');
  const mm = d.getMinutes().toString().padStart(2, '0');
  const ss = d.getSeconds().toString().padStart(2, '0');
  return `${hh}:${mm}:${ss}`;
}

export default function AccountTabScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const toast = useToast();

  const user = useSessionStore((s) => s.user);
  const capitalBudget = useSessionStore((s) => s.capitalBudget);
  const updateProfile = useSessionStore((s) => s.updateProfile);
  const logout = useSessionStore((s) => s.logout);
  const resetSessionStorage = useSessionStore((s) => s.resetSessionStorage);

  const appState = useUiStore((s) => s.appState);
  const lastBackgroundedAt = useUiStore((s) => s.lastBackgroundedAt);
  const lastAutoSavedAt = useUiStore((s) => s.lastAutoSavedAt);
  const autoSaveStatus = useUiStore((s) => s.autoSaveStatus);
  const lifecycleLogs = useUiStore((s) => s.lifecycleLogs);
  const showLifecycleIndicator = useUiStore((s) => s.showLifecycleIndicator);
  const setShowLifecycleIndicator = useUiStore((s) => s.setShowLifecycleIndicator);
  const resetUiStorage = useUiStore((s) => s.resetUiStorage);

  const [editSheetOpen, setEditSheetOpen] = useState(false);
  const [nameInput, setNameInput] = useState('');
  const [budgetInput, setBudgetInput] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  const openEditSheet = () => {
    if (!user) return;
    setNameInput(user.name);
    const activeBudget = capitalBudget ?? getDefaultBudgetForBand(user.capitalBand);
    setBudgetInput(activeBudget ? String(activeBudget) : '');
    setEditSheetOpen(true);
  };

  const handleSaveProfile = async () => {
    const trimmedName = nameInput.trim();
    if (!trimmedName) {
      toast.show('Nama tidak boleh kosong.', 'error');
      return;
    }
    const parsedBudget = budgetInput ? parseInt(budgetInput.replace(/[^0-9]/g, ''), 10) : NaN;
    setSavingProfile(true);
    try {
      await updateProfile({
        name: trimmedName,
        ...(!isNaN(parsedBudget) && parsedBudget > 0 ? { capitalBudget: parsedBudget } : {}),
      });
      toast.show('Profil & modal tersinkronisasi.', 'success');
      setEditSheetOpen(false);
    } catch {
      toast.show('Gagal menyimpan profil.', 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleResetDemo = () => {
    Alert.alert(
      'Reset Data Demo',
      'Hapus semua data tersimpan (profil, modal usaha, draf analisis, preferensi, dan sesi)?',
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Hapus & Reset',
          style: 'destructive',
          onPress: async () => {
            await Promise.all([resetUiStorage(), resetSessionStorage()]);
            toast.show('Semua data tersimpan berhasil direset.', 'info');
            router.replace('/');
          },
        },
      ],
    );
  };

  if (!user) {
    return (
      <View style={[styles.container, { paddingTop: insets.top }]}>
        <ScrollView contentContainerStyle={styles.guestContent}>
          <View style={styles.guestIconCircle}>
            <UserIcon size={48} color={colors.primary} strokeWidth={2} />
          </View>
          <Text style={styles.guestTitle}>Selamat datang!</Text>
          <Text style={styles.guestDesc}>
            Masuk atau daftar untuk menyimpan preferensi modal, berlangganan Premium, dan menggunakan AI Analyst.
          </Text>
          <View style={styles.guestButtons}>
            <Button label="Masuk" onPress={() => router.push('/auth/login')} fullWidth />
            <View style={{ height: spacing.sm }} />
            <Button label="Daftar" onPress={() => router.push('/auth/register')} variant="secondary" fullWidth />
            <View style={{ height: spacing.sm }} />
            <Button
              label="Document Picker"
              onPress={() => router.push('/document-picker')}
              variant="ghost"
              fullWidth
              icon={<FolderOpen size={18} color={colors.primary} strokeWidth={2} />}
            />
          </View>
        </ScrollView>
      </View>
    );
  }

  const menuItems = [
    { icon: Wallet, label: 'Modal & Konteks Usaha', onPress: () => router.push('/profile/capital') },
    { icon: Camera, label: 'Sensor Kamera', onPress: () => router.push('/camera') },
    { icon: FolderOpen, label: 'Document Picker', onPress: () => router.push('/document-picker') },
    { icon: CreditCard, label: 'Status Pembayaran', onPress: () => router.push('/premium/status') },
    { icon: History, label: 'Riwayat Analisis', onPress: () => router.push('/analysis/history') },
    { icon: Bell, label: 'Notifikasi', onPress: () => router.push('/notifications') },
    { icon: Settings, label: 'Pengaturan', onPress: () => router.push('/settings') },
    { icon: HelpCircle, label: 'Bantuan', onPress: () => router.push('/help') },
    { icon: FileText, label: 'Kebijakan Privasi', onPress: () => router.push('/legal/privasi') },
    { icon: FileText, label: 'Syarat & Ketentuan', onPress: () => router.push('/legal/syarat') },
    { icon: FileText, label: 'Disclaimer Prediksi', onPress: () => router.push('/legal/disclaimer') },
  ];

  const handleLogout = () => {
    Alert.alert('Keluar', 'Yakin ingin keluar?', [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Keluar',
        style: 'destructive',
        onPress: async () => {
          await logout();
          router.replace('/');
        },
      },
    ]);
  };

  const activeCapitalDisplay = capitalBudget
    ? `${formatRupiah(capitalBudget)} (${getCapitalBandLabel(user.capitalBand)})`
    : getCapitalBandLabel(user.capitalBand);

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.profileHeader}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{user.name.charAt(0).toUpperCase()}</Text>
          </View>
          <View style={styles.profileInfo}>
            <Text style={styles.profileName}>{user.name}</Text>
            <Text style={styles.profileEmail}>{user.email}</Text>
            <View style={styles.statusRow}>
              {user.isPremium ? (
                <Badge label={`Premium - ${formatDateId(user.premiumEndsAt ?? '')}`} variant="success" />
              ) : (
                <Badge label="Free" variant="neutral" />
              )}
            </View>
          </View>
          <Pressable
            onPress={openEditSheet}
            style={styles.editProfileBtn}
            accessibilityLabel="Edit profil"
            accessibilityRole="button"
          >
            <Edit3 size={16} color={colors.primary} strokeWidth={2} />
            <Text style={styles.editProfileText}>Edit</Text>
          </Pressable>
        </View>

        <Pressable onPress={() => router.push('/profile/capital')}>
          <Card style={styles.capitalCard}>
            <View>
              <Text style={styles.capitalLabel}>Modal Usaha</Text>
              <Text style={styles.capitalValue}>{activeCapitalDisplay}</Text>
            </View>
            <ChevronRight size={18} color={colors.textSubtle} strokeWidth={2} />
          </Card>
        </Pressable>

        {/* Toggleable Lifecycle Status Badge & Log Card (Sprint 10 Demo) */}
        <View style={styles.lifecycleHeaderRow}>
          <View style={styles.lifecycleTitleWrap}>
            <Activity size={15} color={colors.textMuted} strokeWidth={2} />
            <Text style={styles.lifecycleTitle}>Status Siklus Hidup (AppState)</Text>
          </View>
          <Pressable
            onPress={() => setShowLifecycleIndicator(!showLifecycleIndicator)}
            accessibilityLabel="Toggle indikator lifecycle"
            accessibilityRole="button"
          >
            <Text style={styles.lifecycleToggleText}>
              {showLifecycleIndicator ? 'Sembunyikan' : 'Tampilkan'}
            </Text>
          </Pressable>
        </View>

        {showLifecycleIndicator && (
          <Card style={styles.lifecycleCard}>
            <View style={styles.lifecycleRow}>
              <Text style={styles.lifecycleKey}>AppState Saat Ini:</Text>
              <Badge
                label={appState.toUpperCase()}
                variant={appState === 'active' ? 'success' : 'warning'}
              />
            </View>
            <View style={styles.lifecycleRow}>
              <Text style={styles.lifecycleKey}>Background Terakhir:</Text>
              <Text style={styles.lifecycleVal}>{formatTimeShort(lastBackgroundedAt)}</Text>
            </View>
            <View style={styles.lifecycleRow}>
              <Text style={styles.lifecycleKey}>Auto-Save Draf:</Text>
              <Text style={styles.lifecycleVal}>
                {autoSaveStatus === 'saving'
                  ? 'Menyimpan...'
                  : autoSaveStatus === 'saved'
                    ? `Tersimpan (${formatTimeShort(lastAutoSavedAt)})`
                    : 'Siap'}
              </Text>
            </View>
            {lifecycleLogs.length > 0 && (
              <View style={styles.lifecycleLogsWrap}>
                {lifecycleLogs.slice(0, 3).map((entry) => (
                  <Text key={entry.id} style={styles.lifecycleLogLine} numberOfLines={1}>
                    [{formatTimeShort(entry.at)}] {entry.from} → {entry.to}: {entry.note}
                  </Text>
                ))}
              </View>
            )}
          </Card>
        )}

        <View style={styles.menuList}>
          {menuItems.map((item, i) => {
            const Icon = item.icon;
            return (
              <Pressable
                key={i}
                style={styles.menuItem}
                onPress={item.onPress}
                accessibilityLabel={item.label}
                accessibilityRole="button"
              >
                <View style={styles.menuLeft}>
                  <Icon size={20} color={colors.textMuted} strokeWidth={2} />
                  <Text style={styles.menuLabel}>{item.label}</Text>
                </View>
                <ChevronRight size={18} color={colors.textSubtle} strokeWidth={2} />
              </Pressable>
            );
          })}
        </View>

        <Button
          label="Keluar"
          onPress={handleLogout}
          variant="ghost"
          fullWidth
          icon={<LogOut size={18} color={colors.danger} strokeWidth={2} />}
        />
        <View style={{ height: spacing.xs }} />
        <Button
          label="Clear Saved Data / Reset Demo"
          onPress={handleResetDemo}
          variant="secondary"
          size="sm"
          fullWidth
          icon={<RotateCcw size={16} color={colors.primary} strokeWidth={2} />}
        />
      </ScrollView>

      <Sheet
        visible={editSheetOpen}
        onClose={() => setEditSheetOpen(false)}
        title="Edit Profil & Modal"
      >
        <View style={styles.sheetForm}>
          <Input
            label="Nama Lengkap"
            value={nameInput}
            onChangeText={setNameInput}
            placeholder="Masukkan nama tampilan"
            autoCapitalize="words"
            accessibilityLabel="Nama lengkap"
          />
          <Input
            label="Batas Modal Usaha (Rp)"
            value={budgetInput}
            onChangeText={(t) => setBudgetInput(t.replace(/[^0-9]/g, ''))}
            placeholder="Contoh: 15000000"
            keyboardType="numeric"
            accessibilityLabel="Batas modal usaha"
          />
          <View style={{ height: spacing.sm }} />
          <Button
            label="Simpan Perubahan"
            onPress={handleSaveProfile}
            loading={savingProfile}
            fullWidth
          />
        </View>
      </Sheet>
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
  guestIconCircle: {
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
  content: {
    padding: spacing.lg,
    paddingBottom: spacing.xxxl,
  },
  profileHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.lg,
    gap: spacing.md,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: typography.sizes.h1,
    fontFamily: typography.fontFamilyBold,
    color: '#FFFFFF',
  },
  profileInfo: {
    flex: 1,
  },
  profileName: {
    fontSize: typography.sizes.h2,
    fontFamily: typography.fontFamilySemiBold,
    color: colors.text,
  },
  profileEmail: {
    fontSize: typography.sizes.bodySmall,
    fontFamily: typography.fontFamily,
    color: colors.textMuted,
    marginTop: 2,
  },
  statusRow: {
    marginTop: spacing.xs,
  },
  capitalCard: {
    marginBottom: spacing.lg,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  capitalLabel: {
    fontSize: typography.sizes.bodySmall,
    fontFamily: typography.fontFamily,
    color: colors.textMuted,
  },
  capitalValue: {
    fontSize: typography.sizes.h3,
    fontFamily: typography.fontFamilySemiBold,
    color: colors.text,
  },
  menuList: {
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.lg,
    overflow: 'hidden',
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    minHeight: 48,
  },
  menuLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  menuLabel: {
    fontSize: typography.sizes.bodySmall,
    fontFamily: typography.fontFamily,
    color: colors.text,
  },
  editProfileBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radius.small,
    backgroundColor: colors.primarySoft,
  },
  editProfileText: {
    fontSize: typography.sizes.caption,
    fontFamily: typography.fontFamilySemiBold,
    color: colors.primary,
  },
  lifecycleHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  lifecycleTitleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  lifecycleTitle: {
    fontSize: typography.sizes.caption,
    fontFamily: typography.fontFamilySemiBold,
    color: colors.textMuted,
  },
  lifecycleToggleText: {
    fontSize: typography.sizes.caption,
    fontFamily: typography.fontFamilyMedium,
    color: colors.primary,
  },
  lifecycleCard: {
    marginBottom: spacing.lg,
    gap: spacing.xs,
  },
  lifecycleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  lifecycleKey: {
    fontSize: typography.sizes.caption,
    fontFamily: typography.fontFamily,
    color: colors.textMuted,
  },
  lifecycleVal: {
    fontSize: typography.sizes.caption,
    fontFamily: typography.fontFamilySemiBold,
    color: colors.text,
  },
  lifecycleLogsWrap: {
    marginTop: spacing.xs,
    paddingTop: spacing.xs,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    gap: 2,
  },
  lifecycleLogLine: {
    fontSize: 11,
    fontFamily: typography.fontFamily,
    color: colors.textSubtle,
  },
  sheetForm: {
    gap: spacing.sm,
  },
});
