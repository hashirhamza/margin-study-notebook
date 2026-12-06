import { createContext, type ReactNode, useCallback, useContext, useMemo, useRef } from 'react';
import { buildDemo } from './demo';
import { extractItems, normalizeText } from './extract';
import { type Attempt, emptyData, type Item, type ItemStatus, type MarginData, type Source, uid } from './model';
import { downloadText } from './storage';
import { useAccountNotebook, type AccountStatus } from './account-notebook';

interface StoreApi {
  data: MarginData;
  status: AccountStatus;
  addSource: (input: { title: string; course: string; text: string }) => { source: Source; items: Item[] };
  deleteSource: (id: string) => void;
  updateItem: (id: string, patch: Partial<Pick<Item, 'title' | 'type' | 'body' | 'tags'>>) => void;
  setStatus: (ids: string[], status: ItemStatus) => void;
  mergeItems: (ids: string[]) => string | null;
  recordAttempt: (a: Omit<Attempt, 'id' | 'date'>) => void;
  replaceAll: (data: MarginData) => void;
  removeDemo: () => void;
  addDemo: () => void;
  resumePersistence: () => void;
}

const Ctx = createContext<StoreApi | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const { data, setData, status, loaded, retry } = useAccountNotebook();
  const dataRef = useRef(data);
  dataRef.current = data;

  const addSource = useCallback((input: { title: string; course: string; text: string }) => {
    const source: Source = {
      id: uid(),
      title: input.title.trim(),
      course: input.course.trim(),
      text: normalizeText(input.text),
      createdAt: new Date().toISOString(),
      isDemo: false,
    };
    const items = extractItems(source);
    setData((d) => ({ ...d, sources: [source, ...d.sources], items: [...d.items, ...items] }));
    return { source, items };
  }, []);

  const deleteSource = useCallback((id: string) => {
    setData((d) => {
      const items = d.items
        .map((i) => ({ ...i, citations: i.citations.filter((c) => c.sourceId !== id) }))
        .filter((i) => i.citations.length > 0);
      const keep = new Set(items.map((i) => i.id));
      return { ...d, sources: d.sources.filter((s) => s.id !== id), items, attempts: d.attempts.filter((a) => keep.has(a.itemId)) };
    });
  }, []);

  const updateItem = useCallback((id: string, patch: Partial<Pick<Item, 'title' | 'type' | 'body' | 'tags'>>) => {
    setData((d) => ({
      ...d,
      items: d.items.map((i) => {
        if (i.id !== id) return i;
        const bodyChanged = patch.body !== undefined && patch.body !== i.body;
        return { ...i, ...patch, userEdited: i.userEdited || bodyChanged };
      }),
    }));
  }, []);

  const setStatus = useCallback((ids: string[], status: ItemStatus) => {
    const set = new Set(ids);
    setData((d) => ({ ...d, items: d.items.map((i) => (set.has(i.id) ? { ...i, status } : i)) }));
  }, []);

  const mergeItems = useCallback((ids: string[]) => {
    const picked = ids.map((id) => dataRef.current.items.find((i) => i.id === id)).filter((x): x is Item => !!x);
    if (picked.length < 2) return null;
    const citations = picked.flatMap((p) => p.citations);
    const seen = new Set<string>();
    const unique = citations.filter((c) => {
      const k = c.sourceId + '|' + c.excerpt;
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    });
    const merged: Item = {
      id: uid(),
      title: picked[0].title,
      type: picked[0].type,
      body: picked.map((p) => p.body).join('\n\n'),
      tags: Array.from(new Set(picked.flatMap((p) => p.tags))),
      status: 'pending',
      citations: unique,
      createdAt: new Date().toISOString(),
      userEdited: picked.some((p) => p.userEdited),
      isDemo: picked.every((p) => p.isDemo),
      mergedFrom: picked.reduce((n, p) => n + (p.mergedFrom ?? 1), 0),
    };
    const drop = new Set(ids);
    setData((d) => ({
      ...d,
      items: [...d.items.filter((i) => !drop.has(i.id)), merged],
      attempts: d.attempts.map((a) => (drop.has(a.itemId) ? { ...a, itemId: merged.id } : a)),
    }));
    return merged.id;
  }, []);

  const recordAttempt = useCallback((a: Omit<Attempt, 'id' | 'date'>) => {
    setData((d) => ({ ...d, attempts: [...d.attempts, { ...a, id: uid(), date: new Date().toISOString() }] }));
  }, []);

  const replaceAll = useCallback((next: MarginData) => {
    setData(next);
  }, []);

  const resumePersistence = retry;

  const removeDemo = useCallback(() => {
    setData((d) => {
      const demoSrc = new Set(d.sources.filter((s) => s.isDemo).map((s) => s.id));
      const items = d.items
        .map((i) => ({ ...i, citations: i.citations.filter((c) => !demoSrc.has(c.sourceId)) }))
        .filter((i) => i.citations.length > 0);
      const keep = new Set(items.map((i) => i.id));
      return { ...d, sources: d.sources.filter((s) => !s.isDemo), items, attempts: d.attempts.filter((a) => keep.has(a.itemId)) };
    });
  }, []);

  const addDemo = useCallback(() => {
    setData((d) => {
      const demo = buildDemo();
      const have = new Set(d.sources.map((s) => s.id));
      return {
        ...d,
        sources: [...d.sources, ...demo.sources.filter((s) => !have.has(s.id))],
        items: [...d.items, ...demo.items.filter((i) => !d.items.some((x) => x.id === i.id))],
      };
    });
  }, []);

  const api = useMemo(
    () => ({ data, status, addSource, deleteSource, updateItem, setStatus, mergeItems, recordAttempt, replaceAll, removeDemo, addDemo, resumePersistence }),
    [data, status, addSource, deleteSource, updateItem, setStatus, mergeItems, recordAttempt, replaceAll, removeDemo, addDemo, resumePersistence],
  );
  if (!loaded || status.kind === 'saveFailed') {
    return (
      <main className="mx-auto max-w-xl p-8 pt-24" aria-live="polite">
        <p className="eyebrow">Margin · private account</p>
        <h1 className="font-display mt-3 text-3xl">{status.kind === 'saveFailed' ? 'Your notebook needs attention' : 'Opening your notebook…'}</h1>
        <p className="mt-4 leading-relaxed">{status.message ?? 'Loading your sources and progress securely from your account.'}</p>
        {status.kind === 'saveFailed' && (
          <div className="mt-6 flex flex-wrap gap-3">
            {loaded && <button className="btn btn-primary" onClick={() => downloadText('margin-unsaved-study-guide.json', JSON.stringify(data, null, 2))}>Download unsaved JSON</button>}
            <button className="btn btn-outline" onClick={retry}>Retry</button>
            {loaded && <button className="btn btn-outline" onClick={() => {
              downloadText('margin-unsaved-study-guide.json', JSON.stringify(data, null, 2));
              window.location.reload();
            }}>Download changes &amp; reload saved version</button>}
          </div>
        )}
      </main>
    );
  }
  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}

export function useStore() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useStore outside provider');
  return v;
}

export { emptyData };
