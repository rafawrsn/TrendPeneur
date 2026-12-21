
import { useState, useEffect } from 'react';
import { Stack, SplashScreen } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useFrameworkReady } from '@/hooks/useFrameworkReady';
import { useFonts } from 'expo-font';
import {
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
} from '@expo-google-fonts/plus-jakarta-sans';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ToastProvider } from '@/src/components/ui/Toast';
import { ErrorBoundary } from '@/src/components/ui/ErrorBoundary';
import { useSessionStore } from '@/src/stores/session';
import { useUiStore } from '@/src/stores/ui';
import { setupNotificationHandler } from '@/src/push/notifications';
import { usePushRegistration } from '@/src/push/usePushRegistration';
import { useNotificationResponse } from '@/src/push/useNotificationResponse';
import { useAppLifecycle } from '@/src/hooks/useAppLifecycle';

setupNotificationHandler();

function PushNotificationObserver() {
  usePushRegistration();
  useNotificationResponse();
  return null;
}

function AppLifecycleObserver() {
  useAppLifecycle({ syncGlobalStore: true });
  return null;
}

SplashScreen.preventAutoHideAsync();

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 5 * 60 * 1000,
    },
  },
});

export default function RootLayout() {
  useFrameworkReady();

  const [isReady, setIsReady] = useState(false);

  const [fontsLoaded, fontError] = useFonts({
    'PlusJakartaSans': PlusJakartaSans_400Regular,
    'PlusJakartaSans-Medium': PlusJakartaSans_500Medium,
    'PlusJakartaSans-SemiBold': PlusJakartaSans_600SemiBold,
    'PlusJakartaSans-Bold': PlusJakartaSans_700Bold,
  });

  const initializeSession = useSessionStore((s) => s.initialize);
  const isSessionInitialized = useSessionStore((s) => s.isInitialized);
  const initializeUi = useUiStore((s) => s.initialize);
  const isUiHydrated = useUiStore((s) => s.isHydrated);

  useEffect(() => {
    async function prepare() {
      try {
        await Promise.all([initializeSession(), initializeUi()]);
      } finally {
        setIsReady(true);
      }
    }

    prepare();
  }, [initializeSession, initializeUi]);

  useEffect(() => {
    if ((fontsLoaded || fontError) && isReady && isSessionInitialized && isUiHydrated) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded, fontError, isReady, isSessionInitialized, isUiHydrated]);

  if (
    (!fontsLoaded && !fontError) ||
    !isReady ||
    !isSessionInitialized ||
    !isUiHydrated
  ) {
    return null;
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <QueryClientProvider client={queryClient}>
        <SafeAreaProvider>
          <ErrorBoundary>
            <ToastProvider>
              <PushNotificationObserver />
              <AppLifecycleObserver />
              <Stack screenOptions={{ headerShown: false }}>
                <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
                <Stack.Screen name="auth" options={{ headerShown: false }} />

                <Stack.Screen name="search" options={{ headerShown: false, presentation: 'modal' }} />
                <Stack.Screen name="settings" options={{ headerShown: false, presentation: 'card' }} />
                <Stack.Screen name="notifications" options={{ headerShown: false, presentation: 'card' }} />
                <Stack.Screen name="push-lab" options={{ headerShown: false, presentation: 'card' }} />
                <Stack.Screen name="help" options={{ headerShown: false, presentation: 'card' }} />
                <Stack.Screen name="business-documents" options={{ headerShown: false, presentation: 'card' }} />

                <Stack.Screen
                  name="camera"
                  options={{
                    headerShown: false,
                    presentation: 'fullScreenModal',
                  }}
                />
                <Stack.Screen
                  name="camera-pick-product"
                  options={{
                    headerShown: false,
                    presentation: 'card',
                  }}
                />

                <Stack.Screen
                  name="+not-found"
                  options={{
                    title: 'Halaman Tidak Ditemukan',
                    headerShown: true,
                  }}
                />
              </Stack>

              <StatusBar style="dark" />
            </ToastProvider>
          </ErrorBoundary>
        </SafeAreaProvider>
      </QueryClientProvider>
    </GestureHandlerRootView>
  );
}
