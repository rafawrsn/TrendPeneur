// [REQUIREMENT: Task 01 - GPS Location Hook]
import { useState, useCallback, useRef, useEffect } from 'react';
import * as Location from 'expo-location';
import { useLocationStore } from '../stores/location';
import type { LocationFix } from './types';

const LOCATION_TIMEOUT_MS = 12000;

export interface UseCurrentLocationResult {
  isLoading: boolean;
  error: string | null;
  canAskAgain: boolean;
  requestPermissionAndGetLocation: (showExplainerIfNeeded?: () => void) => Promise<LocationFix | null>;
  getCurrentPosition: () => Promise<LocationFix | null>;
  permissionStatus: Location.PermissionStatus | 'undetermined' | null;
}

function withTimeout<T>(promise: Promise<T>, ms: number, timeoutMessage: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(timeoutMessage));
    }, ms);
    promise
      .then((value) => {
        clearTimeout(timer);
        resolve(value);
      })
      .catch((err) => {
        clearTimeout(timer);
        reject(err);
      });
  });
}

export function useCurrentLocation(): UseCurrentLocationResult {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [canAskAgain, setCanAskAgain] = useState(true);
  const isMountedRef = useRef(true);
  const inFlightPositionRef = useRef<Promise<LocationFix | null> | null>(null);
  const inFlightPermissionRef = useRef<Promise<LocationFix | null> | null>(null);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const permissionStatus = useLocationStore((s) => s.permissionStatus);
  const setPermissionStatus = useLocationStore((s) => s.setPermissionStatus);
  const setCurrentFix = useLocationStore((s) => s.setCurrentFix);
  const simulationEnabled = useLocationStore((s) => s.simulationEnabled);

  const getCurrentPosition = useCallback(async (): Promise<LocationFix | null> => {
    if (inFlightPositionRef.current) {
      return inFlightPositionRef.current;
    }

    const task = (async (): Promise<LocationFix | null> => {
      if (isMountedRef.current) {
        setIsLoading(true);
        setError(null);
      }

      try {
        // Check current permission status first
        const perm = await Location.getForegroundPermissionsAsync();
        setPermissionStatus(perm.status);
        if (isMountedRef.current) {
          setCanAskAgain(perm.canAskAgain);
        }

        if (perm.status !== Location.PermissionStatus.GRANTED) {
          if (isMountedRef.current) {
            setError('Izin lokasi belum diberikan.');
            setIsLoading(false);
          }
          return null;
        }

        // Check if location services are enabled on device
        const hasServices = await Location.hasServicesEnabledAsync();
        if (!hasServices) {
          if (isMountedRef.current) {
            setError(
              'Layanan lokasi (GPS) pada perangkat dalam keadaan nonaktif. Mohon aktifkan GPS perangkat lalu coba lagi.'
            );
            setIsLoading(false);
          }
          return null;
        }

        let loc: Location.LocationObject | null = null;
        try {
          // Balanced accuracy balances battery consumption and precision
          loc = await withTimeout(
            Location.getCurrentPositionAsync({
              accuracy: Location.Accuracy.Balanced,
            }),
            LOCATION_TIMEOUT_MS,
            'Waktu pengambilan lokasi habis. Pastikan sinyal GPS tersedia.'
          );
        } catch (primaryErr) {
          // Fallback to last known position if current position fails or times out
          try {
            loc = await Location.getLastKnownPositionAsync();
          } catch {
            loc = null;
          }
          if (!loc) {
            throw primaryErr;
          }
        }

        const fix: LocationFix = {
          lat: loc.coords.latitude,
          lng: loc.coords.longitude,
          accuracy: loc.coords.accuracy != null ? Math.round(loc.coords.accuracy) : null,
          timestamp: loc.timestamp || Date.now(),
          source: 'gps',
        };

        // Only override store fix if not currently in simulation mode
        if (!simulationEnabled) {
          setCurrentFix(fix);
        }

        if (isMountedRef.current) {
          setIsLoading(false);
        }
        return fix;
      } catch (err: unknown) {
        const errMessage =
          err instanceof Error ? err.message : 'Gagal memperoleh lokasi saat ini.';
        if (isMountedRef.current) {
          setError(`Lokasi tidak tersedia: ${errMessage}`);
          setIsLoading(false);
        }
        return null;
      } finally {
        inFlightPositionRef.current = null;
      }
    })();

    inFlightPositionRef.current = task;
    return task;
  }, [setPermissionStatus, setCurrentFix, simulationEnabled]);

  const requestPermissionAndGetLocation = useCallback(
    async (): Promise<LocationFix | null> => {
      if (inFlightPermissionRef.current) {
        return inFlightPermissionRef.current;
      }

      const task = (async (): Promise<LocationFix | null> => {
        if (isMountedRef.current) {
          setIsLoading(true);
          setError(null);
        }

        try {
          const perm = await Location.requestForegroundPermissionsAsync();
          setPermissionStatus(perm.status);
          if (isMountedRef.current) {
            setCanAskAgain(perm.canAskAgain);
          }

          if (perm.status !== Location.PermissionStatus.GRANTED) {
            if (isMountedRef.current) {
              setError(
                'Izin akses lokasi ditolak oleh pengguna. Aktifkan izin lokasi untuk menggunakan fitur ini.'
              );
              setIsLoading(false);
            }
            return null;
          }

          return await getCurrentPosition();
        } catch (err: unknown) {
          const errMessage =
            err instanceof Error ? err.message : 'Gagal meminta izin lokasi.';
          if (isMountedRef.current) {
            setError(`Kesalahan izin: ${errMessage}`);
            setIsLoading(false);
          }
          return null;
        } finally {
          inFlightPermissionRef.current = null;
        }
      })();

      inFlightPermissionRef.current = task;
      return task;
    },
    [setPermissionStatus, getCurrentPosition]
  );

  return {
    isLoading,
    error,
    canAskAgain,
    requestPermissionAndGetLocation,
    getCurrentPosition,
    permissionStatus,
  };
}
