import { ITEM_TYPES, type MarginData, SCHEMA_VERSION } from './model';

export const STORAGE_KEY = 'margin.notebook';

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
    if (!s.id || !s.title.trim() || !s.course.trim()) return 'A source needs an ID, title and course.';
  }
  for (const it of items) {
    if (!isObj(it) || !isStr(it.id) || !isStr(it.title) || !isStr(it.body) || !Array.isArray(it.citations)) return 'An item entry is malformed.';
    if (!ITEM_TYPES.includes(it.type as never)) return `Unknown item type "${String(it.type)}".`;
    if (!['pending', 'approved', 'discarded'].includes(it.status as string)) return 'An item has an unknown status.';
    if (!it.id || !it.title.trim() || !it.citations.length) return 'An item needs an ID, title and source citation.';
    if (it.tags !== undefined && (!Array.isArray(it.tags) || it.tags.some((t) => !isStr(t)))) return 'Item tags must be text.';
    for (const c of it.citations as unknown[]) {
      if (!isObj(c) || !isStr(c.sourceId) || !isStr(c.excerpt)) return 'An item citation is malformed.';
    }
  }
  for (const a of attempts) {
    if (!isObj(a) || !isStr(a.id) || !isStr(a.itemId) || !isStr(a.date) || !['flashcard', 'quiz'].includes(a.mode as string)) return 'A study attempt is malformed.';
    if (a.confidence !== undefined && ![1, 2, 3].includes(a.confidence as number)) return 'A recall rating is malformed.';
    if (a.correct !== undefined && typeof a.correct !== 'boolean') return 'A quiz result is malformed.';
  }
  const data = input as unknown as MarginData;
  const sourceIds = new Set(data.sources.map((s) => s.id));
  const itemIds = new Set(data.items.map((i) => i.id));
  if (sourceIds.size !== sources.length || itemIds.size !== items.length ||
    new Set(data.attempts.map((a) => a.id)).size !== attempts.length) return 'The notebook contains duplicate IDs.';
  if (data.items.some((i) => i.citations.some((c) => !sourceIds.has(c.sourceId))) ||
    data.attempts.some((a) => !itemIds.has(a.itemId))) return 'The notebook contains a broken source or study link.';
  return {
    version: SCHEMA_VERSION,
    sources: data.sources.map((s) => ({ ...s, isDemo: !!s.isDemo, createdAt: s.createdAt || new Date().toISOString() })),
    items: data.items.map((i) => ({ ...i, createdAt: i.createdAt || new Date().toISOString(), tags: Array.isArray(i.tags) ? i.tags : [], citations: i.citations.map((c) => ({ ...c, locator: c.locator ?? '' })) })),
    attempts: data.attempts,
  };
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
