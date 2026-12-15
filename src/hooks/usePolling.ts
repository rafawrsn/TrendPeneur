import { useEffect, useRef, useState, useCallback } from 'react';

export function usePolling(
  fn: (signal: AbortSignal) => Promise<boolean>, // returns true to continue polling, false to stop
  intervalMs: number,
  enabled = true,
  maxAttempts = 60,
) {
  const [isPolling, setIsPolling] = useState(enabled);
  const attemptsRef = useRef(0);
  const fnRef = useRef(fn);

  useEffect(() => {
    fnRef.current = fn;
  }, [fn]);

  const stop = useCallback(() => {
    setIsPolling(false);
  }, []);

  const start = useCallback(() => {
    attemptsRef.current = 0;
    setIsPolling(true);
  }, []);

  useEffect(() => {
    if (!enabled || !isPolling) return;

    let active = true;
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout> | null = null;

    const tick = async () => {
      if (!active || controller.signal.aborted) return;
      if (attemptsRef.current >= maxAttempts) {
        setIsPolling(false);
        return;
      }
      attemptsRef.current++;
      try {
        const shouldContinue = await fnRef.current(controller.signal);
        if (!active || controller.signal.aborted) return;
        if (shouldContinue) {
          timer = setTimeout(tick, intervalMs);
        } else {
          setIsPolling(false);
        }
      } catch {
        if (active && !controller.signal.aborted) {
          timer = setTimeout(tick, intervalMs);
        }
      }
    };

    timer = setTimeout(tick, intervalMs);

    return () => {
      active = false;
      controller.abort();
      if (timer) {
        clearTimeout(timer);
      }
    };
  }, [enabled, isPolling, intervalMs, maxAttempts]);

  return { isPolling, stop, start };
}
