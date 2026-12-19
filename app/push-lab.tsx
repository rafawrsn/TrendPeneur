// [REQUIREMENT: Task 02 - Send Push Notification & Admin Simulator]
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  TouchableOpacity,
  Alert,
  Platform,
} from 'react-native';
import * as Notifications from 'expo-notifications';
import { useRouter } from 'expo-router';
import {
  ArrowLeft,
  Send,
  Trash2,
  TrendingUp,
  BrainCircuit,
  Clock,
  Smartphone,
  BellRing,
} from 'lucide-react-native';
import { colors, typography, spacing, radius } from '@/src/theme/tokens';
import { Card } from '@/src/components/ui/Card';
import { Badge } from '@/src/components/ui/Badge';
import { Button } from '@/src/components/ui/Button';
import { Chip } from '@/src/components/ui/Chip';
import { EmptyState } from '@/src/components/ui/EmptyState';
import { useToast } from '@/src/components/ui/Toast';
import { useSessionStore } from '@/src/stores/session';
import { usePushStore } from '@/src/stores/push';
import { IS_MOCK } from '@/src/config/env';
import { getService, type PushPayload } from '@/src/api';
import { MockTrendPreneurService } from '@/src/api/mockService';
import { sendPush, maskToken } from '@/src/push/mockPushServer';
import {
  ensureAndroidChannels,
  getPermissionStatus,
  requestPermission,
} from '@/src/push/notifications';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function PushLabScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const user = useSessionStore((s) => s.user);

  const permissionStatus = usePushStore((s) => s.permissionStatus);
  const setPermissionStatus = usePushStore((s) => s.setPermissionStatus);
  const token = usePushStore((s) => s.token);
  const tokenType = usePushStore((s) => s.tokenType);
  const registered = usePushStore((s) => s.registered);
  const events = usePushStore((s) => s.events);
  const clearEvents = usePushStore((s) => s.clearEvents);

  const [selectedDelay, setSelectedDelay] = useState<number>(1); // 1 = Sekarang, 5, 15
  const [isSendingTrend, setIsSendingTrend] = useState(false);
  const [isSendingAnalysis, setIsSendingAnalysis] = useState(false);
  const [schedulingDelay, setSchedulingDelay] = useState<number | null>(null);

  useEffect(() => {
    getPermissionStatus().then(setPermissionStatus);
  }, [setPermissionStatus]);

  // If not in mock mode, render EmptyState
  if (!IS_MOCK) {
    return (
      <View style={[styles.container, { paddingTop: insets.top }]}>
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} accessibilityLabel="Kembali" accessibilityRole="button">
            <ArrowLeft size={22} color={colors.text} strokeWidth={2} />
          </Pressable>
          <Text style={styles.headerTitle}>Simulator Admin (Push Lab)</Text>
        </View>
        <EmptyState
          title="Simulator Tidak Tersedia"
          message="Layar Push Lab hanya dapat diakses dalam mode simulasi/pengembangan (EXPO_PUBLIC_USE_MOCK=true)."
        />
      </View>
    );
  }

  // Determine delivery mode
  const isGenuine = Boolean(token?.startsWith('ExponentPushToken[') && !token?.includes('SIMULATED'));
  const deliveryModeLabel = isGenuine
    ? 'Expo Push API (Remote Push Provider)'
    : 'Local Simulated (expo-notifications)';

  /**
   * Action 1: Send "Tren Produk Naik"
   * Picks a product with direction 'naik' from getTrendingProducts()
   */
  const handleSendTrendAlert = async () => {
    if (!user) {
      toast.show('Silakan masuk terlebih dahulu.', 'error');
      return;
    }

    setIsSendingTrend(true);
    try {
      const service = getService();
      const trendingList = await service.getTrendingProducts();
      // Pick product with direction 'naik', or fallback to first product
      const risingProduct =
        trendingList.find((item) => item.direction === 'naik')?.product ??
        trendingList[0]?.product;

      if (!risingProduct) {
        toast.show('Tidak ada data produk tren yang tersedia.', 'error');
        return;
      }

      const payload: PushPayload = {
        title: `Tren naik: ${risingProduct.name}`,
        body: `Momentum produk ${risingProduct.name} sedang meningkat pesat. Buka untuk menganalisis peluangnya!`,
        data: {
          type: 'trend_alert',
          screen: 'product',
          id: risingProduct.slug,
        },
      };

      if (service instanceof MockTrendPreneurService) {
        const targetTokens = service.deliverPush(user.id, payload);
        if (targetTokens.length === 0) {
          toast.show(
            'Notifikasi dibatalkan oleh preferensi pengguna atau belum ada perangkat terdaftar.',
            'info'
          );
          return;
        }

        const result = await sendPush({
          tokens: targetTokens,
          payload,
          delaySeconds: selectedDelay,
        });

        if (result.ok) {
          toast.show(
            selectedDelay > 1
              ? `Notifikasi tren dikirim dalam ${selectedDelay} detik (${result.mode})!`
              : `Notifikasi tren terkirim (${result.mode})!`,
            'success'
          );
        } else {
          toast.show(`Gagal mengirim notifikasi: ${result.error}`, 'error');
        }
      }
    } catch {
      toast.show('Terjadi kesalahan saat memproses pengiriman push.', 'error');
    } finally {
      setIsSendingTrend(false);
    }
  };

  /**
   * Action 2: Send "Analisis AI Selesai"
   * Uses the latest COMPLETED analysis from getAnalyses()
   */
  const handleSendAnalysisAlert = async () => {
    if (!user) {
      toast.show('Silakan masuk terlebih dahulu.', 'error');
      return;
    }

    setIsSendingAnalysis(true);
    try {
      const service = getService();
      const analyses = await service.getAnalyses();
      const completedAnalysis = analyses.find((a) => a.status === 'COMPLETED');

      if (!completedAnalysis) {
        Alert.alert(
          'Belum Ada Analisis Selesai',
          'Diperlukan akun Premium dan minimal 1 analisis AI yang berstatus COMPLETED. Buka tab AI Analyst untuk membuat analisis terlebih dahulu.'
        );
        return;
      }

      const payload: PushPayload = {
        title: `Analisis Selesai: ${completedAnalysis.productName}`,
        body: `Hasil analisis ketahanan 5–10 tahun untuk "${completedAnalysis.productName}" telah siap dilihat.`,
        data: {
          type: 'analysis_ready',
          screen: 'analysis',
          id: completedAnalysis.id,
        },
      };

      if (service instanceof MockTrendPreneurService) {
        const targetTokens = service.deliverPush(user.id, payload);
        if (targetTokens.length === 0) {
          toast.show(
            'Notifikasi dibatalkan oleh preferensi pengguna atau belum ada perangkat terdaftar.',
            'info'
          );
          return;
        }

        const result = await sendPush({
          tokens: targetTokens,
          payload,
          delaySeconds: selectedDelay,
        });

        if (result.ok) {
          toast.show(
            selectedDelay > 1
              ? `Notifikasi analisis dikirim dalam ${selectedDelay} detik (${result.mode})!`
              : `Notifikasi analisis terkirim (${result.mode})!`,
            'success'
          );
        } else {
          toast.show(`Gagal mengirim notifikasi: ${result.error}`, 'error');
        }
      }
    } catch {
      toast.show('Terjadi kesalahan saat memproses pengiriman push.', 'error');
    } finally {
      setIsSendingAnalysis(false);
    }
  };

  const handleScheduleQuickNotification = async (delaySeconds: 0 | 5 | 10) => {
    if (Platform.OS === 'web') {
      toast.show('Notifikasi terjadwal hanya berjalan di perangkat mobile (Expo Go).', 'info');
      return;
    }

    setSchedulingDelay(delaySeconds);
    try {
      let status = await getPermissionStatus();
      if (status !== Notifications.PermissionStatus.GRANTED) {
        status = await requestPermission();
      }
      setPermissionStatus(status);
      if (status !== Notifications.PermissionStatus.GRANTED) {
        toast.show('Izin notifikasi ditolak. Aktifkan di pengaturan perangkat.', 'error');
        return;
      }

      await ensureAndroidChannels();

      const label =
        delaySeconds === 0
          ? 'Instan'
          : `Terjadwal ${delaySeconds} Detik`;

      await Notifications.scheduleNotificationAsync({
        content: {
          title: `Uji Notifikasi (${label})`,
          body:
            delaySeconds === 0
              ? 'Notifikasi instan berhasil muncul dari expo-notifications!'
              : `Notifikasi ini muncul setelah jeda ${delaySeconds} detik (aman saat aplikasi ditutup atau layar mati).`,
          data: {
            type: 'trend_alert',
            screen: 'notifications',
          },
          sound: 'default',
        },
        trigger:
          delaySeconds === 0
            ? null
            : {
                type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
                seconds: delaySeconds,
                channelId: 'trend_alerts',
              },
      });

      toast.show(
        delaySeconds === 0
          ? 'Notifikasi instan dipicu!'
          : `Notifikasi dijadwalkan muncul dalam ${delaySeconds} detik. Silakan tutup aplikasi atau matikan layar.`,
        'success'
      );
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Gagal menjadwalkan notifikasi.';
      toast.show(msg, 'error');
    } finally {
      setSchedulingDelay(null);
    }
  };

  const formatEventTime = (isoString: string) => {
    try {
      const date = new Date(isoString);
      return date.toLocaleTimeString('id-ID', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      });
    } catch {
      return isoString;
    }
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} accessibilityLabel="Kembali" accessibilityRole="button">
          <ArrowLeft size={22} color={colors.text} strokeWidth={2} />
        </Pressable>
        <Text style={styles.headerTitle}>Simulator Admin (Push Lab)</Text>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Catatan Arsitektur Edukasi */}
        <View style={styles.architectureNoteCard}>
          <Text style={styles.architectureNoteTitle}>
            Sprint 09: Pengujian Push Notification Server
          </Text>
          <Text style={styles.architectureNoteBody}>
            Panel ini mensimulasikan peran <Text style={styles.bold}>Application Server</Text> yang
            memicu pengiriman pesan push ke perangkat melalui push provider (Expo Push Service atau
            Local Simulation).
          </Text>
        </View>

        {/* 1. KARTU STATUS PERANGKAT & TOKEN */}
        <Text style={styles.sectionTitle}>1. Status Perangkat & Token</Text>
        <Card style={styles.statusCard}>
          <View style={styles.statusRow}>
            <Text style={styles.statusLabel}>Izin Sistem:</Text>
            <Badge
              label={permissionStatus ?? 'Belum Diatur'}
              variant={permissionStatus === 'granted' ? 'success' : 'warning'}
            />
          </View>

          <View style={styles.statusRow}>
            <Text style={styles.statusLabel}>Tipe Token:</Text>
            <Badge
              label={tokenType === 'expo' ? 'Asli (Expo)' : 'Simulasi (Local)'}
              variant={tokenType === 'expo' ? 'success' : 'neutral'}
            />
          </View>

          <View style={styles.statusRow}>
            <Text style={styles.statusLabel}>Masked Token:</Text>
            <Text style={styles.tokenText}>{token ? maskToken(token) : '(Belum terdaftar)'}</Text>
          </View>

          <View style={styles.statusRow}>
            <Text style={styles.statusLabel}>Status Registrasi:</Text>
            <Badge
              label={registered ? 'Terdaftar di Mock Server' : 'Belum Terdaftar'}
              variant={registered ? 'accent' : 'danger'}
            />
          </View>

          <View style={styles.divider} />

          <View style={styles.deliveryModeRow}>
            <Smartphone size={16} color={colors.textMuted} />
            <View style={{ flex: 1 }}>
              <Text style={styles.deliveryModeTitle}>Modus Pengiriman:</Text>
              <Text style={styles.deliveryModeValue}>{deliveryModeLabel}</Text>
            </View>
          </View>
        </Card>

        {/* 2. PILIHAN JEDA PENGIRIMAN (DELAY PICKER) */}
        <Text style={styles.sectionTitle}>2. Jeda Pengiriman (Delay Demo)</Text>
        <Card style={styles.delayCard}>
          <View style={styles.delayChipsRow}>
            <Chip
              label="⚡ Sekarang (1s)"
              selected={selectedDelay === 1}
              onPress={() => setSelectedDelay(1)}
            />
            <Chip
              label="⏳ 5 Detik"
              selected={selectedDelay === 5}
              onPress={() => setSelectedDelay(5)}
            />
            <Chip
              label="⏱️ 15 Detik"
              selected={selectedDelay === 15}
              onPress={() => setSelectedDelay(15)}
            />
          </View>
          <Text style={styles.delayHint}>
            {selectedDelay === 1 && 'Demo Foreground: Notifikasi tiba saat aplikasi sedang terbuka.'}
            {selectedDelay === 5 &&
              'Demo Background: Tekan tombol Home atau kunci layar segera setelah menekan tombol kirim.'}
            {selectedDelay === 15 &&
              'Demo Terminated (Cold Start): Tutup aplikasi secara penuh dari App Switcher setelah menekan tombol kirim.'}
          </Text>
        </Card>

        {/* 3. AKSI PENGIRIMAN PESAN */}
        <Text style={styles.sectionTitle}>3. Pemicu Pengiriman Push (Task 02)</Text>
        <Card style={styles.actionsCard}>
          <View style={styles.actionItem}>
            <View style={styles.actionHeader}>
              <TrendingUp size={20} color={colors.primary} />
              <View style={{ flex: 1 }}>
                <Text style={styles.actionTitle}>Kirim: Tren Produk Naik</Text>
                <Text style={styles.actionSubtitle}>
                  Deep link target: /product/[slug] (halaman detail produk)
                </Text>
              </View>
            </View>
            <Button
              label="Kirim Notifikasi Tren"
              loading={isSendingTrend}
              onPress={handleSendTrendAlert}
              icon={<Send size={16} color={colors.surface} />}
              fullWidth
            />
          </View>

          <View style={styles.divider} />

          <View style={styles.actionItem}>
            <View style={styles.actionHeader}>
              <BrainCircuit size={20} color={colors.accent} />
              <View style={{ flex: 1 }}>
                <Text style={styles.actionTitle}>Kirim: Analisis AI Selesai</Text>
                <Text style={styles.actionSubtitle}>
                  Deep link target: /analysis/[id] (halaman hasil analisis)
                </Text>
              </View>
            </View>
            <Button
              label="Kirim Notifikasi Analisis Selesai"
              variant="secondary"
              loading={isSendingAnalysis}
              onPress={handleSendAnalysisAlert}
              icon={<Send size={16} color={colors.primary} />}
              fullWidth
            />
          </View>
        </Card>

        {/* 3B. UJI NOTIFIKASI CEPAT (INSTAN / 5 DETIK / 10 DETIK) */}
        <Text style={styles.sectionTitle}>Uji Notifikasi Cepat (Close App / Layar Mati)</Text>
        <Card style={styles.actionsCard}>
          <View style={styles.actionItem}>
            <View style={styles.actionHeader}>
              <BellRing size={20} color={colors.primary} />
              <View style={{ flex: 1 }}>
                <Text style={styles.actionTitle}>Test Jadwal Notifikasi Lokal</Text>
                <Text style={styles.actionSubtitle}>
                  Menggunakan native OS scheduler sehingga tetap muncul walau aplikasi ditutup atau layar HP dimatikan.
                </Text>
              </View>
            </View>
            <Button
              label="1. Notifikasi Instan (Langsung)"
              loading={schedulingDelay === 0}
              disabled={schedulingDelay !== null}
              onPress={() => handleScheduleQuickNotification(0)}
              icon={<BellRing size={16} color={colors.surface} />}
              fullWidth
            />
            <Button
              label="2. Notifikasi 5 Detik"
              variant="secondary"
              loading={schedulingDelay === 5}
              disabled={schedulingDelay !== null}
              onPress={() => handleScheduleQuickNotification(5)}
              icon={<Clock size={16} color={colors.primary} />}
              fullWidth
            />
            <Button
              label="3. Notifikasi 10 Detik"
              variant="secondary"
              loading={schedulingDelay === 10}
              disabled={schedulingDelay !== null}
              onPress={() => handleScheduleQuickNotification(10)}
              icon={<Clock size={16} color={colors.primary} />}
              fullWidth
            />
          </View>
        </Card>

        {/* 4. EVENT LOG (HISTORY) */}
        <View style={styles.logHeaderRow}>
          <Text style={styles.sectionTitle}>4. Log Event Push ({events.length})</Text>
          {events.length > 0 && (
            <TouchableOpacity
              style={styles.clearBtn}
              onPress={clearEvents}
              accessibilityRole="button"
              accessibilityLabel="Bersihkan log event"
            >
              <Trash2 size={14} color={colors.danger} />
              <Text style={styles.clearBtnText}>Bersihkan</Text>
            </TouchableOpacity>
          )}
        </View>

        <Card style={styles.logCard}>
          {events.length === 0 ? (
            <View style={styles.emptyLogWrap}>
              <Clock size={24} color={colors.textSubtle} />
              <Text style={styles.emptyLogText}>Belum ada event push yang tercatat.</Text>
              <Text style={styles.emptyLogSubtext}>
                Kirim notifikasi di atas dan ketuk banner notifikasi untuk melihat catatan event.
              </Text>
            </View>
          ) : (
            events.map((evt) => (
              <View key={evt.id} style={styles.logItem}>
                <View style={styles.logItemHeader}>
                  <Badge
                    label={evt.kind}
                    variant={
                      evt.kind === 'cold-start-tapped'
                        ? 'danger'
                        : evt.kind === 'tapped'
                        ? 'accent'
                        : 'neutral'
                    }
                  />
                  <Badge
                    label={evt.appState}
                    variant={evt.appState === 'foreground' ? 'success' : 'warning'}
                  />
                  <Text style={styles.logTime}>{formatEventTime(evt.at)}</Text>
                </View>
                <Text style={styles.logTitle}>{evt.title}</Text>
              </View>
            ))
          )}
        </Card>
      </ScrollView>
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
  architectureNoteCard: {
    backgroundColor: colors.primarySoft,
    borderColor: colors.primary,
    borderWidth: 1,
    borderRadius: radius.card,
    padding: spacing.md,
    marginBottom: spacing.lg,
  },
  architectureNoteTitle: {
    fontSize: typography.sizes.bodySmall,
    fontFamily: typography.fontFamilySemiBold,
    color: colors.primaryDark,
    marginBottom: spacing.xs,
  },
  architectureNoteBody: {
    fontSize: typography.sizes.caption,
    fontFamily: typography.fontFamily,
    color: colors.text,
    lineHeight: 18,
  },
  bold: { fontFamily: typography.fontFamilySemiBold },
  sectionTitle: {
    fontSize: typography.sizes.bodySmall,
    fontFamily: typography.fontFamilySemiBold,
    color: colors.textMuted,
    marginBottom: spacing.sm,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  statusCard: {
    marginBottom: spacing.lg,
    gap: spacing.sm,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  statusLabel: {
    fontSize: typography.sizes.bodySmall,
    fontFamily: typography.fontFamily,
    color: colors.textMuted,
  },
  tokenText: {
    fontSize: typography.sizes.caption,
    fontFamily: typography.fontFamilyMedium,
    color: colors.text,
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: spacing.xs,
  },
  deliveryModeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  deliveryModeTitle: {
    fontSize: typography.sizes.caption,
    fontFamily: typography.fontFamilySemiBold,
    color: colors.textMuted,
  },
  deliveryModeValue: {
    fontSize: typography.sizes.caption,
    fontFamily: typography.fontFamily,
    color: colors.text,
    marginTop: 2,
  },
  delayCard: {
    marginBottom: spacing.lg,
    gap: spacing.sm,
  },
  delayChipsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    flexWrap: 'wrap',
  },
  delayHint: {
    fontSize: typography.sizes.caption,
    fontFamily: typography.fontFamily,
    color: colors.textMuted,
    lineHeight: 18,
  },
  actionsCard: {
    marginBottom: spacing.lg,
    gap: spacing.md,
  },
  actionItem: {
    gap: spacing.md,
  },
  actionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  actionTitle: {
    fontSize: typography.sizes.body,
    fontFamily: typography.fontFamilySemiBold,
    color: colors.text,
  },
  actionSubtitle: {
    fontSize: typography.sizes.caption,
    fontFamily: typography.fontFamily,
    color: colors.textSubtle,
    marginTop: 2,
  },
  logHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  clearBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 4,
    paddingHorizontal: 8,
  },
  clearBtnText: {
    fontSize: typography.sizes.caption,
    fontFamily: typography.fontFamilySemiBold,
    color: colors.danger,
  },
  logCard: {
    marginBottom: spacing.xl,
    padding: spacing.md,
    gap: spacing.sm,
  },
  emptyLogWrap: {
    alignItems: 'center',
    paddingVertical: spacing.lg,
    gap: spacing.xs,
  },
  emptyLogText: {
    fontSize: typography.sizes.bodySmall,
    fontFamily: typography.fontFamilySemiBold,
    color: colors.textMuted,
    marginTop: spacing.xs,
  },
  emptyLogSubtext: {
    fontSize: typography.sizes.caption,
    fontFamily: typography.fontFamily,
    color: colors.textSubtle,
    textAlign: 'center',
  },
  logItem: {
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    gap: 4,
  },
  logItemHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  logTime: {
    fontSize: typography.sizes.caption,
    fontFamily: typography.fontFamily,
    color: colors.textSubtle,
    marginLeft: 'auto',
  },
  logTitle: {
    fontSize: typography.sizes.bodySmall,
    fontFamily: typography.fontFamilyMedium,
    color: colors.text,
  },
});
