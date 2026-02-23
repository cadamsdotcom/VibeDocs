import { useState, useEffect, useRef, useCallback } from 'react';

interface UseAutosaveOptions {
  delay?: number;
  enabled?: boolean;
}

export function useAutosave(
  dirty: boolean,
  onSave: () => Promise<void>,
  options?: UseAutosaveOptions
): { saving: boolean; lastSaved: Date | null } {
  const { delay = 1500, enabled = true } = options ?? {};
  const [saving, setSaving] = useState(false);
  const [lastSaved, setLastSaved] = useState<Date | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const onSaveRef = useRef(onSave);
  const dirtyRef = useRef(dirty);

  // Keep refs up to date so the flush-on-unmount uses the latest callback/state
  onSaveRef.current = onSave;
  dirtyRef.current = dirty;

  const flush = useCallback(async () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setSaving(true);
    try {
      await onSaveRef.current();
      setLastSaved(new Date());
    } finally {
      setSaving(false);
    }
  }, []);

  // Debounce: when dirty + enabled, start timer
  useEffect(() => {
    if (!dirty || !enabled) {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      return;
    }

    timerRef.current = setTimeout(() => {
      timerRef.current = null;
      flush();
    }, delay);

    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [dirty, enabled, delay, flush]);

  // Flush on unmount if dirty (best-effort save before navigation)
  useEffect(() => {
    return () => {
      if (dirtyRef.current) {
        onSaveRef.current().catch(() => {});
      }
    };
  }, []);

  return { saving, lastSaved };
}
