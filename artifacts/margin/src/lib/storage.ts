import { demoData } from './demo';
import { ITEM_TYPES, type MarginData, SCHEMA_VERSION } from './model';

export const STORAGE_KEY = 'margin.notebook';

export type StorageStatus =
  | { kind: 'ok' }
  | { kind: 'unavailable'; message: string }
  | { kind: 'corrupt'; message: string; raw: string }
  | { kind: 'saveFailed'; message: string };

const isObj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null;
const isStr = (x: unknown): x is string => typeof x === 'string';

/** Validates and migrates unknown JSON into MarginData. Returns an error string when invalid. */
export function validateData(input: unknown): MarginData | string {
  if (!isObj(input)) return 'The file is not a Margin notebook (expected a JSON object).';
  const version = input.version;
  if (typeof version !== 'number') return 'Missing schema version.';
  if (version > SCHEMA_VERSION) return `This notebook uses schema version ${version}, newer than this app supports (${SCHEMA_VERSION}).`;
  const { sources, items, attempts } = input;
  if (!Array.isArray(sources) || !Array.isArray(items) || !Array.isArray(attempts)) return 'Missing sources, items or attempts lists.';
  for (const s of sources) {
    if (!isObj(s) || !isStr(s.id) || !isStr(s.title) || !isStr(s.text) || !isStr(s.course)) return 'A source entry is malformed.';
  }
  for (const it of items) {
    if (!isObj(it) || !isStr(it.id) || !isStr(it.title) || !isStr(it.body) || !Array.isArray(it.citations)) return 'An item entry is malformed.';
    if (!ITEM_TYPES.includes(it.type as never)) return `Unknown item type "${String(it.type)}".`;
    if (!['pending', 'approved', 'discarded'].includes(it.status as string)) return 'An item has an unknown status.';
    for (const c of it.citations as unknown[]) {
      if (!isObj(c) || !isStr(c.sourceId) || !isStr(c.excerpt)) return 'An item citation is malformed.';
    }
  }
  for (const a of attempts) {
    if (!isObj(a) || !isStr(a.itemId) || !isStr(a.date)) return 'A study attempt is malformed.';
  }
  const data = input as unknown as MarginData;
  return {
    version: SCHEMA_VERSION,
    sources: data.sources.map((s) => ({ ...s, isDemo: !!s.isDemo, createdAt: s.createdAt || new Date().toISOString() })),
    items: data.items.map((i) => ({ ...i, tags: Array.isArray(i.tags) ? i.tags : [], citations: i.citations.map((c) => ({ ...c, locator: c.locator ?? '' })) })),
    attempts: data.attempts,
  };
}

export function loadData(): { data: MarginData; status: StorageStatus; fresh: boolean } {
  let raw: string | null;
  try {
    raw = window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return {
      data: demoData(),
      status: { kind: 'unavailable', message: 'This browser is blocking local storage (private mode or a site-data setting). Margin is running with demo data in memory only; nothing you add will survive a reload.' },
      fresh: true,
    };
  }
  if (!raw) return { data: demoData(), status: { kind: 'ok' }, fresh: true };
  try {
    const v = validateData(JSON.parse(raw));
    if (typeof v === 'string') throw new Error(v);
    return { data: v, status: { kind: 'ok' }, fresh: false };
  } catch (e) {
    return {
      data: demoData(),
      status: {
        kind: 'corrupt',
        message: `Your saved notebook could not be read (${(e as Error).message}). It has been left untouched and saving is paused. Download the raw data, or start fresh to overwrite it.`,
        raw,
      },
      fresh: true,
    };
  }
}

export function saveData(data: MarginData): { ok: true } | { ok: false; error: string } {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    return { ok: true };
  } catch (e) {
    const quota = e instanceof DOMException && (e.name === 'QuotaExceededError' || e.code === 22);
    return {
      ok: false,
      error: quota
        ? 'Browser storage is full. Your latest change is only in memory. Export a backup, then remove large sources.'
        : 'Saving to browser storage failed. Your latest change is only in memory. Export a backup now.',
    };
  }
}

export function bytesUsed(data: MarginData): number {
  return new Blob([JSON.stringify(data)]).size;
}

export function downloadText(filename: string, text: string, type = 'application/json') {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
