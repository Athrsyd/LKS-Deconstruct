import { useCallback, useEffect, useRef, useState } from 'react';

export type SaveStatus = 'idle' | 'saving' | 'saved' | 'error';

export function useDebouncedSave<T>(
  saveFn: (value: T) => Promise<void>,
  delayMs = 1500,
) {
  const [status, setStatus] = useState<SaveStatus>('idle');
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const saveFnRef = useRef(saveFn);
  const pendingValueRef = useRef<{ hasValue: boolean; value: T | undefined }>({
    hasValue: false,
    value: undefined,
  });

  useEffect(() => {
    saveFnRef.current = saveFn;
  }, [saveFn]);

  const clearPendingTimer = useCallback(() => {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const executeSave = useCallback(async (value: T) => {
    pendingValueRef.current = { hasValue: false, value: undefined };
    setStatus('saving');
    try {
      await saveFnRef.current(value);
      setStatus('saved');
    } catch {
      setStatus('error');
    }
  }, []);

  const scheduleSave = useCallback(
    (value: T) => {
      clearPendingTimer();
      pendingValueRef.current = { hasValue: true, value };
      setStatus('saving');

      timerRef.current = setTimeout(() => {
        timerRef.current = null;
        void executeSave(value);
      }, delayMs);
    },
    [clearPendingTimer, delayMs, executeSave],
  );

  const flushNow = useCallback(async () => {
    clearPendingTimer();
    if (pendingValueRef.current.hasValue) {
      const value = pendingValueRef.current.value as T;
      await executeSave(value);
    }
  }, [clearPendingTimer, executeSave]);

  const resetStatus = useCallback(() => {
    clearPendingTimer();
    pendingValueRef.current = { hasValue: false, value: undefined };
    setStatus('idle');
  }, [clearPendingTimer]);

  useEffect(() => {
    return () => {
      clearPendingTimer();
    };
  }, [clearPendingTimer]);

  return { status, scheduleSave, flushNow, resetStatus };
}
