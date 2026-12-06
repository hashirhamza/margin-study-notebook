import { useCallback, useEffect, useRef, useState } from 'react';
import { getNotebook, saveNotebook } from '@workspace/api-client-react';
import { emptyData, type MarginData } from './model';
import { validateData } from './storage';

export type AccountStatus =
  | { kind: 'loading' | 'saving' | 'ok'; message?: string }
  | { kind: 'saveFailed'; message: string };

/** One writer at a time, with revision checks across tabs/devices. No private local cache. */
export function useAccountNotebook() {
  const [data, setData] = useState<MarginData>(emptyData);
  const [loaded, setLoaded] = useState(false);
  const [status, setStatus] = useState<AccountStatus>({ kind: 'loading' });
  const current = useRef(data);
  current.current = data;
  const saved = useRef<MarginData | null>(null);
  const revision = useRef(0);
  const pending = useRef<MarginData | null>(null);
  const busy = useRef(false);
  const paused = useRef(false);
  const live = useRef(true);
  const controller = useRef(new AbortController());

  const flush = useCallback(async () => {
    if (!live.current || busy.current || paused.current || !saved.current) return;
    busy.current = true;
    try {
      while (live.current && pending.current && pending.current !== saved.current) {
        const next: MarginData = pending.current;
        setStatus({ kind: 'saving' });
        const result = await saveNotebook({ revision: revision.current, data: next }, {
          credentials: 'same-origin', signal: controller.current.signal,
        });
        if (!live.current) return;
        revision.current = result.revision;
        saved.current = next;
      }
      if (live.current) setStatus({ kind: 'ok' });
    } catch (e) {
      if (!live.current) return;
      paused.current = true;
      const code = (e as { status?: number }).status;
      setStatus({
        kind: 'saveFailed',
        message: code === 409
          ? 'Another tab or device saved a newer notebook. Your changes are still here but have not been saved. Download them before reloading; we will not overwrite the newer version.'
          : code === 401
            ? 'Your session expired. Download your unsaved notebook before signing in again.'
            : 'Could not save to your account. Your changes are still in this page, not safely saved. Download a JSON copy or retry before leaving.',
      });
    } finally {
      busy.current = false;
    }
  }, []);

  useEffect(() => {
    live.current = true;
    const load = async () => {
      try {
        const result = await getNotebook({ credentials: 'same-origin', cache: 'no-store', signal: controller.current.signal });
        const valid = validateData(result.data);
        if (typeof valid === 'string') throw new Error(valid);
        if (!live.current) return;
        revision.current = result.revision;
        saved.current = valid;
        pending.current = valid;
        current.current = valid;
        setData(valid);
        setLoaded(true);
        setStatus({ kind: 'ok' });
      } catch {
        if (live.current) setStatus({ kind: 'saveFailed', message: 'Could not load your account notebook. No local data has been used or overwritten. Check your connection and sign-in, then reload.' });
      }
    };
    void load();
    return () => { live.current = false; controller.current.abort(); };
  }, []);

  useEffect(() => {
    if (!loaded || data === saved.current) return;
    pending.current = data;
    if (paused.current) return;
    setStatus({ kind: 'saving' });
    const timer = window.setTimeout(() => void flush(), 150);
    return () => window.clearTimeout(timer);
  }, [data, loaded, flush]);

  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => {
      if (saved.current && current.current !== saved.current) {
        event.preventDefault();
        event.returnValue = '';
      }
    };
    // Only refresh a clean view. Never replace an unsaved edit with a remote response.
    const refresh = async () => {
      if (!loaded || busy.current || paused.current || current.current !== saved.current) return;
      const before = saved.current;
      try {
        const result = await getNotebook({ credentials: 'same-origin', cache: 'no-store', signal: controller.current.signal });
        if (!live.current || busy.current || paused.current || current.current !== before) return;
        if (result.revision === revision.current) return;
        const valid = validateData(result.data);
        if (typeof valid === 'string') return;
        revision.current = result.revision;
        saved.current = valid;
        pending.current = valid;
        current.current = valid;
        setData(valid);
      } catch { /* A read failure never replaces the current data or hides a save failure. */ }
    };
    window.addEventListener('beforeunload', warn);
    window.addEventListener('focus', refresh);
    const timer = window.setInterval(refresh, 30000);
    return () => {
      window.removeEventListener('beforeunload', warn);
      window.removeEventListener('focus', refresh);
      window.clearInterval(timer);
    };
  }, [loaded]);

  const retry = useCallback(() => {
    paused.current = false;
    if (!loaded) { window.location.reload(); return; }
    void flush();
  }, [loaded, flush]);

  const visibleStatus: AccountStatus = status.kind === 'ok' && loaded && data !== saved.current
    ? { kind: 'saving' } : status;
  return { data, setData, loaded, status: visibleStatus, retry };
}
