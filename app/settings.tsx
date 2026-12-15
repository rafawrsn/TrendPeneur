import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, Switch, Alert, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import {
  ArrowLeft,
  ChevronRight,
  Trash2,
  LogOut,
  HelpCircle,
  FileText,
  Bell,
  Sliders,
  ExternalLink,
  Smartphone,
  Info,
  Activity,
  RotateCcw,
} from 'lucide-react-native';
import * as Notifications from 'expo-notifications';
import { colors, typography, spacing, radius } from '@/src/theme/tokens';
import { Card } from '@/src/components/ui/Card';
import { Badge } from '@/src/components/ui/Badge';
import { Button } from '@/src/components/ui/Button';
import { Sheet } from '@/src/components/ui/Sheet';
import { useToast } from '@/src/components/ui/Toast';
import { useSessionStore } from '@/src/stores/session';
import { useUiStore } from '@/src/stores/ui';
import { IS_MOCK, APP_VERSION } from '@/src/config/env';
import { getService } from '@/src/api';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { usePushRegistration } from '@/src/push/usePushRegistration';
import { maskToken } from '@/src/push/mockPushServer';

function formatTimeShort(iso: string | null): string {
  if (!iso) return '-';
  const d = new Date(iso);
  const hh = d.getHours().toString().padStart(2, '0');
  const mm = d.getMinutes().toString().padStart(2, '0');
  const ss = d.getSeconds().toString().padStart(2, '0');
  return `${hh}:${mm}:${ss}`;
}

export default function SettingsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const user = useSessionStore((s) => s.user);
  const logout = useSessionStore((s) => s.logout);
  const resetSessionStorage = useSessionStore((s) => s.resetSessionStorage);
  const simulateAiFailure = useUiStore((s) => s.simulateAiFailure);
  const setSimulateAiFailure = useUiStore((s) => s.setSimulateAiFailure);
  const showLifecycleIndicator = useUiStore((s) => s.showLifecycleIndicator);
  const setShowLifecycleIndicator = useUiStore((s) => s.setShowLifecycleIndicator);
  const lastSelectedCategory = useUiStore((s) => s.lastSelectedCategory);
  const themePreference = useUiStore((s) => s.themePreference);
  const setThemePreference = useUiStore((s) => s.setThemePreference);
  const appState = useUiStore((s) => s.appState);
  const lastBackgroundedAt = useUiStore((s) => s.lastBackgroundedAt);
  const lastAutoSavedAt = useUiStore((s) => s.lastAutoSavedAt);
  const autoSaveStatus = useUiStore((s) => s.autoSaveStatus);
  const resetUiStorage = useUiStore((s) => s.resetUiStorage);

  // [REQUIREMENT: Task 01 - Register Device for Notification]
  const {
    permissionStatus,
    token,
    tokenType,
    registered,
    isRegistering,
    showExplanationSheet,
    setShowExplanationSheet,
    enablePush,
    confirmEnablePush,
    openSettings,
  } = usePushRegistration();

  // [REQUIREMENT: useState] - Mengelola preferensi jenis notifikasi push pengguna
  const [trendAlerts, setTrendAlerts] = useState(true);
  const [analysisReady, setAnalysisReady] = useState(true);

  // [REQUIREMENT: useEffect] - Memuat preferensi notifikasi saat pengguna telah terotentikasi
  useEffect(() => {
    if (!user) return;
    let isMounted = true;
    const controller = new AbortController();

    async function loadPreferences() {
      try {
        const prefs = await getService().getNotificationPreferences(controller.signal);
        if (isMounted && !controller.signal.aborted) {
          setTrendAlerts(prefs.trendAlerts);
          setAnalysisReady(prefs.analysisReady);
        }
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') return;
        // Fallback default
      }
    }

    loadPreferences();
    return () => {
      isMounted = false;
      controller.abort();
    };
  }, [user]);

  const handleToggleTrendAlerts = async (value: boolean) => {
    const prev = trendAlerts;
    setTrendAlerts(value); // Optimistic update
    try {
      await getService().updateNotificationPreferences({ trendAlerts: value });
    } catch {
      setTrendAlerts(prev); // Rollback on failure
      toast.show('Gagal menyimpan preferensi notifikasi.', 'error');
    }
  };

  const handleToggleAnalysisReady = async (value: boolean) => {
    const prev = analysisReady;
    setAnalysisReady(value); // Optimistic update
    try {
      await getService().updateNotificationPreferences({ analysisReady: value });
    } catch {
      setAnalysisReady(prev); // Rollback on failure
      toast.show('Gagal menyimpan preferensi notifikasi.', 'error');
    }
  };

  const handleDeleteAccount = () => {
    Alert.alert(
      'Hapus Akun',
      'Akun dan semua data kamu akan dihapus permanen. Yakin?',
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Hapus',
          style: 'destructive',
          onPress: async () => {
            Alert.alert('Konfirmasi', 'Tindakan ini tidak dapat dibatalkan. Lanjutkan?', [
              { text: 'Batal', style: 'cancel' },
              {
                text: 'Ya, hapus',
                style: 'destructive',
                onPress: async () => {
                  try {
                    await getService().deleteAccount();
                    await logout();
                    toast.show('Akun dihapus.', 'info');
                    // [REQUIREMENT: router.replace] - Mengganti stack navigasi ke halaman awal saat akun dihapus
                    router.replace('/');
                  } catch {
                    toast.show('Gagal menghapus akun.', 'error');
                  }
                },
              },
            ]);
          },
        },
      ],
    );
  };

  const handleLogout = () => {
    Alert.alert('Keluar', 'Yakin ingin keluar?', [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Keluar',
        style: 'destructive',
        onPress: async () => {
          await logout();
          // [REQUIREMENT: router.replace] - Mengganti stack navigasi ke halaman awal saat logout (membersihkan sesi)
          router.replace('/');
        },
      },
    ]);
  };

  const handleResetSavedData = () => {
    Alert.alert(
      'Clear Saved Data / Reset Demo',
      'Hapus semua data tersimpan (profil, modal usaha, draf analisis, preferensi kategori, dan sesi demo)?',
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Hapus & Reset',
          style: 'destructive',
          onPress: async () => {
            await Promise.all([resetUiStorage(), resetSessionStorage()]);
            toast.show('Data tersimpan dibersihkan & demo direset.', 'info');
            router.replace('/');
          },
        },
      ],
    );
  };

  const menuItems = [
    // [REQUIREMENT: router.push] - Menambahkan layar baru ke stack navigasi
    ...(IS_MOCK
      ? [
          {
            icon: Bell,
            label: 'Simulator Admin (Push Lab)',
            onPress: () => router.push('/push-lab' as any),
          },
        ]
      : []),
    { icon: HelpCircle, label: 'Bantuan', onPress: () => router.push('/help') },
    { icon: FileText, label: 'Kebijakan Privasi', onPress: () => router.push('/legal/privasi') },
    { icon: FileText, label: 'Syarat & Ketentuan', onPress: () => router.push('/legal/syarat') },
    { icon: FileText, label: 'Disclaimer Prediksi', onPress: () => router.push('/legal/disclaimer') },
  ];

  const renderPermissionBadge = () => {
    if (Platform.OS === 'web') {
      return <Badge label="Khusus Mobile" variant="neutral" />;
    }
    if (permissionStatus === Notifications.PermissionStatus.GRANTED) {
      return <Badge label="Diizinkan" variant="success" />;
    }
    if (permissionStatus === Notifications.PermissionStatus.DENIED) {
      return <Badge label="Ditolak" variant="danger" />;
    }
    return <Badge label="Belum diatur" variant="warning" />;
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        {/* [REQUIREMENT: router.back] - Kembali ke layar sebelumnya di stack navigasi */}
        <Pressable onPress={() => router.back()} accessibilityLabel="Kembali" accessibilityRole="button">
          <ArrowLeft size={22} color={colors.text} strokeWidth={2} />
        </Pressable>
        <Text style={styles.headerTitle}>Pengaturan</Text>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* --------------------------------------------------------- */}
        {/* SEKSI NOTIFIKASI PUSH                                     */}
        {/* --------------------------------------------------------- */}
        <Text style={styles.sectionHeaderTitle}>Notifikasi</Text>

        {Platform.OS === 'web' ? (
          <Card style={styles.notifCard}>
            <View style={styles.webInfoRow}>
              <Info size={20} color={colors.info} strokeWidth={2} />
              <Text style={styles.webInfoText}>
                Push notification tersedia di aplikasi mobile (Android/iOS). Fitur dinonaktifkan di peramban web.
              </Text>
            </View>
          </Card>
        ) : !user ? (
          <Card style={styles.notifCard}>
            <View style={styles.guestNoticeWrap}>
              <Bell size={24} color={colors.primary} strokeWidth={2} />
              <Text style={styles.guestNoticeTitle}>Notifikasi Push Khusus Pengguna</Text>
              <Text style={styles.guestNoticeText}>
                Masuk ke akun TrendPreneur untuk mengaktifkan notifikasi tren produk baru dan pembaruan hasil analisis AI.
              </Text>
              <View style={{ height: spacing.sm }} />
              <Button
                label="Masuk ke Akun"
                size="sm"
                onPress={() => router.push('/auth/login?returnTo=/settings' as any)}
                fullWidth
              />
            </View>
          </Card>
        ) : (
          <Card style={styles.notifCard}>
            {/* Status Izin Sistem */}
            <View style={styles.permissionRow}>
              <View style={styles.permissionLeft}>
                <Bell size={20} color={colors.text} strokeWidth={2} />
                <View>
                  <Text style={styles.settingItemTitle}>Status Izin Notifikasi</Text>
                  <Text style={styles.settingItemSubtitle}>Izin sistem notifikasi perangkat</Text>
                </View>
              </View>
              {renderPermissionBadge()}
            </View>

            {/* Aksi Izin: Aktifkan / Buka Pengaturan */}
            {permissionStatus === Notifications.PermissionStatus.DENIED && (
              <View style={styles.permissionActionRow}>
                <Text style={styles.permissionWarningText}>
                  Izin notifikasi dinonaktifkan di pengaturan perangkat. Buka pengaturan untuk mengaktifkan kembali.
                </Text>
                <Button
                  label="Buka Pengaturan"
                  size="sm"
                  variant="secondary"
                  onPress={openSettings}
                  icon={<ExternalLink size={14} color={colors.primary} />}
                />
              </View>
            )}

            {permissionStatus !== Notifications.PermissionStatus.GRANTED &&
              permissionStatus !== Notifications.PermissionStatus.DENIED && (
                <View style={styles.permissionActionRow}>
                  <Text style={styles.permissionWarningText}>
                    Aktifkan notifikasi untuk menerima kabar tren dan hasil analisis AI secara berkala.
                  </Text>
                  <Button
                    label="Aktifkan Notifikasi"
                    size="sm"
                    loading={isRegistering}
                    onPress={enablePush}
                  />
                </View>
              )}

            {/* Token Info & Kategori Toggle (Aktif jika izin granted) */}
            {permissionStatus === Notifications.PermissionStatus.GRANTED && (
              <>
                <View style={styles.divider} />

                {/* Token Identitas Perangkat */}
                <View style={styles.tokenSection}>
                  <View style={styles.tokenHeaderRow}>
                    <Smartphone size={16} color={colors.textMuted} />
                    <Text style={styles.tokenSectionTitle}>Push Token Perangkat</Text>
                  </View>
                  <View style={styles.tokenDetailRow}>
                    <Text style={styles.tokenLabel}>Token:</Text>
                    <Text style={styles.tokenValue} numberOfLines={1}>
                      {token ? maskToken(token) : '(Memuat...)'}
                    </Text>
                  </View>
                  <View style={styles.tokenDetailRow}>
                    <Text style={styles.tokenLabel}>Tipe Token:</Text>
                    <Badge
                      label={tokenType === 'expo' ? 'Asli (Expo Push)' : 'Simulasi (Lokal)'}
                      variant={tokenType === 'expo' ? 'success' : 'neutral'}
                    />
                  </View>
                  <View style={styles.tokenDetailRow}>
                    <Text style={styles.tokenLabel}>Status Server:</Text>
                    <Badge
                      label={registered ? 'Terdaftar' : 'Belum Terdaftar'}
                      variant={registered ? 'accent' : 'warning'}
                    />
                  </View>
                </View>

                <View style={styles.divider} />

                {/* Toggle Kategori: Tren Produk Naik */}
                <View style={styles.toggleRow}>
                  <View style={styles.toggleTextGroup}>
                    <Text style={styles.settingItemTitle}>Tren Produk Naik</Text>
                    <Text style={styles.settingItemSubtitle}>
                      Kirim alert saat produk terpilih mengalami lonjakan momentum
                    </Text>
                  </View>
                  <Switch
                    value={trendAlerts}
                    onValueChange={handleToggleTrendAlerts}
                    trackColor={{ false: colors.border, true: colors.primary }}
                  />
                </View>

                {/* Toggle Kategori: Analisis AI Selesai */}
                <View style={[styles.toggleRow, { marginTop: spacing.md }]}>
                  <View style={styles.toggleTextGroup}>
                    <Text style={styles.settingItemTitle}>Analisis AI Selesai</Text>
                    <Text style={styles.settingItemSubtitle}>
                      Kirim pemberitahuan saat komputasi analisis ketahanan selesai
                    </Text>
                  </View>
                  <Switch
                    value={analysisReady}
                    onValueChange={handleToggleAnalysisReady}
                    trackColor={{ false: colors.border, true: colors.primary }}
                  />
                </View>
              </>
            )}
          </Card>
        )}

        <View style={{ height: spacing.sm }} />

        {/* --------------------------------------------------------- */}
        {/* PENYIMPANAN & SIKLUS HIDUP (SPRINT 10)                    */}
        {/* --------------------------------------------------------- */}
        <Text style={styles.sectionHeaderTitle}>Persistensi & Siklus Hidup</Text>
        <Card style={styles.notifCard}>
          <View style={styles.toggleRow}>
            <View style={styles.toggleLeft}>
              <Activity size={20} color={colors.primary} strokeWidth={2} />
              <View style={styles.toggleTextGroup}>
                <Text style={styles.settingItemTitle}>Indikator App Lifecycle</Text>
                <Text style={styles.settingItemSubtitle}>
                  Tampilkan badge AppState & auto-save di tab Akun
                </Text>
              </View>
            </View>
            <Switch
              value={showLifecycleIndicator}
              onValueChange={setShowLifecycleIndicator}
              trackColor={{ false: colors.border, true: colors.primary }}
            />
          </View>

          <View style={styles.divider} />

          <View style={styles.tokenSection}>
            <View style={styles.tokenDetailRow}>
              <Text style={styles.tokenLabel}>AppState Aktif:</Text>
              <Badge
                label={appState.toUpperCase()}
                variant={appState === 'active' ? 'success' : 'warning'}
              />
            </View>
            <View style={styles.tokenDetailRow}>
              <Text style={styles.tokenLabel}>Background Terakhir:</Text>
              <Text style={styles.tokenValue}>{formatTimeShort(lastBackgroundedAt)}</Text>
            </View>
            <View style={styles.tokenDetailRow}>
              <Text style={styles.tokenLabel}>Auto-Save Draf:</Text>
              <Text style={styles.tokenValue}>
                {autoSaveStatus === 'saved'
                  ? `Tersimpan (${formatTimeShort(lastAutoSavedAt)})`
                  : 'Siap'}
              </Text>
            </View>
            <View style={styles.tokenDetailRow}>
              <Text style={styles.tokenLabel}>Kategori Terakhir:</Text>
              <Text style={styles.tokenValue}>{lastSelectedCategory}</Text>
            </View>
          </View>

          <View style={styles.divider} />

          <View style={styles.toggleRow}>
            <View style={styles.toggleTextGroup}>
              <Text style={styles.settingItemTitle}>Preferensi Tema UI</Text>
              <Text style={styles.settingItemSubtitle}>
                Tersimpan di AsyncStorage: {themePreference === 'light' ? 'Terang' : 'Ikuti Sistem'}
              </Text>
            </View>
            <Pressable
              style={styles.themePill}
              onPress={() => setThemePreference(themePreference === 'light' ? 'system' : 'light')}
              accessibilityLabel="Ubah preferensi tema UI"
              accessibilityRole="button"
            >
              <Text style={styles.themePillText}>
                {themePreference === 'light' ? 'Light' : 'System'}
              </Text>
            </Pressable>
          </View>

          <View style={{ height: spacing.md }} />
          <Button
            label="Clear Saved Data / Reset Demo"
            onPress={handleResetSavedData}
            variant="secondary"
            size="sm"
            fullWidth
            icon={<RotateCcw size={16} color={colors.primary} strokeWidth={2} />}
          />
        </Card>

        {/* --------------------------------------------------------- */}
        {/* PENGATURAN LAINNYA & DEV MOCK                             */}
        {/* --------------------------------------------------------- */}
        {IS_MOCK && (
          <Card style={styles.toggleCard}>
            <View style={styles.toggleRow}>
              <View style={styles.toggleLeft}>
                <Sliders size={20} color={colors.textMuted} strokeWidth={2} />
                <Text style={styles.settingItemTitle}>Simulasikan kegagalan AI</Text>
              </View>
              <Switch
                value={simulateAiFailure}
                onValueChange={setSimulateAiFailure}
                trackColor={{ false: colors.border, true: colors.danger }}
              />
            </View>
            <Text style={styles.toggleHint}>Jika aktif, analisis AI akan gagal (demo saja).</Text>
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

        <View style={{ height: spacing.lg }} />
        <Button
          label="Keluar"
          onPress={handleLogout}
          variant="ghost"
          fullWidth
          icon={<LogOut size={18} color={colors.danger} strokeWidth={2} />}
        />
        <View style={{ height: spacing.sm }} />
        <Pressable
          style={styles.deleteAccountButton}
          onPress={handleDeleteAccount}
          accessibilityLabel="Hapus akun"
          accessibilityRole="button"
        >
          <Trash2 size={18} color={colors.danger} strokeWidth={2} />
          <Text style={styles.deleteAccountText}>Hapus Akun</Text>
        </Pressable>

        <Text style={styles.versionText}>TrendPreneur v{APP_VERSION}</Text>
      </ScrollView>

      {/* Sheet Penjelasan Izin Notifikasi (Pre-permission explanation) */}
      <Sheet
        visible={showExplanationSheet}
        onClose={() => setShowExplanationSheet(false)}
        title="Izin Notifikasi Push"
      >
        <View style={styles.sheetContent}>
          <Text style={styles.sheetBody}>
            TrendPreneur membutuhkan izin notifikasi untuk mengirimkan info peluang produk yang sedang tren naik
            serta memberikan kabar saat hasil analisis AI ketahanan bisnis kamu telah selesai dihitung.
          </Text>
          <View style={styles.sheetFeatureList}>
            <Text style={styles.sheetFeatureItem}>• Notifikasi lonjakan tren produk real-time</Text>
            <Text style={styles.sheetFeatureItem}>• Status komputasi AI selesai di latar belakang</Text>
            <Text style={styles.sheetFeatureItem}>• Deep-linking langsung ke halaman produk & hasil analisis</Text>
          </View>
          <View style={styles.sheetActions}>
            <Button
              label="Aktifkan Sekarang"
              onPress={confirmEnablePush}
              loading={isRegistering}
              fullWidth
            />
            <Button
              label="Nanti Saja"
              variant="ghost"
              onPress={() => setShowExplanationSheet(false)}
              fullWidth
            />
          </View>
        </View>
      </Sheet>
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
  sectionHeaderTitle: {
    fontSize: typography.sizes.bodySmall,
    fontFamily: typography.fontFamilySemiBold,
    color: colors.textMuted,
    marginBottom: spacing.sm,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  notifCard: {
    marginBottom: spacing.lg,
    padding: spacing.lg,
  },
  permissionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  permissionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    flex: 1,
  },
  settingItemTitle: {
    fontSize: typography.sizes.body,
    fontFamily: typography.fontFamilySemiBold,
    color: colors.text,
  },
  settingItemSubtitle: {
    fontSize: typography.sizes.caption,
    fontFamily: typography.fontFamily,
    color: colors.textSubtle,
    marginTop: 2,
  },
  permissionActionRow: {
    marginTop: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    gap: spacing.sm,
  },
  permissionWarningText: {
    fontSize: typography.sizes.caption,
    fontFamily: typography.fontFamily,
    color: colors.textMuted,
    lineHeight: 18,
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: spacing.md,
  },
  tokenSection: {
    backgroundColor: colors.bg,
    borderRadius: radius.small,
    padding: spacing.md,
    gap: spacing.xs,
  },
  tokenHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginBottom: spacing.xs,
  },
  tokenSectionTitle: {
    fontSize: typography.sizes.caption,
    fontFamily: typography.fontFamilySemiBold,
    color: colors.textMuted,
  },
  tokenDetailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  tokenLabel: {
    fontSize: typography.sizes.caption,
    fontFamily: typography.fontFamily,
    color: colors.textSubtle,
  },
  tokenValue: {
    fontSize: typography.sizes.caption,
    fontFamily: typography.fontFamilyMedium,
    color: colors.text,
    maxWidth: '65%',
  },
  toggleCard: { marginBottom: spacing.md },
  toggleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  toggleLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    flex: 1,
  },
  toggleTextGroup: {
    flex: 1,
    paddingRight: spacing.md,
  },
  toggleHint: {
    fontSize: typography.sizes.caption,
    fontFamily: typography.fontFamily,
    color: colors.textSubtle,
    marginTop: spacing.xs,
  },
  webInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  webInfoText: {
    fontSize: typography.sizes.bodySmall,
    fontFamily: typography.fontFamily,
    color: colors.textMuted,
    flex: 1,
    lineHeight: 20,
  },
  guestNoticeWrap: {
    alignItems: 'center',
    textAlign: 'center',
    paddingVertical: spacing.sm,
    gap: spacing.xs,
  },
  guestNoticeTitle: {
    fontSize: typography.sizes.h3,
    fontFamily: typography.fontFamilySemiBold,
    color: colors.text,
    textAlign: 'center',
  },
  guestNoticeText: {
    fontSize: typography.sizes.caption,
    fontFamily: typography.fontFamily,
    color: colors.textMuted,
    textAlign: 'center',
    lineHeight: 18,
  },
  menuList: {
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.border,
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
  deleteAccountButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.md,
  },
  deleteAccountText: {
    fontSize: typography.sizes.bodySmall,
    fontFamily: typography.fontFamilySemiBold,
    color: colors.danger,
  },
  versionText: {
    fontSize: typography.sizes.caption,
    fontFamily: typography.fontFamily,
    color: colors.textSubtle,
    textAlign: 'center',
    marginTop: spacing.xl,
  },
  sheetContent: {
    gap: spacing.md,
    marginTop: spacing.sm,
  },
  sheetBody: {
    fontSize: typography.sizes.bodySmall,
    fontFamily: typography.fontFamily,
    color: colors.text,
    lineHeight: 20,
  },
  sheetFeatureList: {
    backgroundColor: colors.bg,
    padding: spacing.md,
    borderRadius: radius.small,
    gap: spacing.xs,
  },
  sheetFeatureItem: {
    fontSize: typography.sizes.caption,
    fontFamily: typography.fontFamilyMedium,
    color: colors.textMuted,
  },
  sheetActions: {
    gap: spacing.xs,
    marginTop: spacing.sm,
  },
  themePill: {
    backgroundColor: colors.primarySoft,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.pill,
  },
  themePillText: {
    fontSize: typography.sizes.caption,
    fontFamily: typography.fontFamilySemiBold,
    color: colors.primary,
  },
});
