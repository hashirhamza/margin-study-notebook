export const SCHEMA_VERSION = 1;

export type ItemType = 'concept' | 'terminology' | 'system' | 'process' | 'how-to' | 'question';
export const ITEM_TYPES: ItemType[] = ['concept', 'terminology', 'system', 'process', 'how-to', 'question'];
export const TYPE_LABEL: Record<ItemType, string> = {
  concept: 'Concept',
  terminology: 'Terminology',
  system: 'System',
  process: 'Process',
  'how-to': 'How-to',
  question: 'Question',
};

export type ItemStatus = 'pending' | 'approved' | 'discarded';

export interface Source {
  id: string;
  title: string;
  course: string;
  text: string;
  createdAt: string;
  isDemo: boolean;
}

export interface Citation {
  sourceId: string;
  excerpt: string;
  locator: string;
}

export interface Item {
  id: string;
  title: string;
  type: ItemType;
  body: string;
  tags: string[];
  status: ItemStatus;
  citations: Citation[];
  createdAt: string;
  isDemo?: boolean;
  userEdited?: boolean;
  mergedFrom?: number;
}

export interface Attempt {
  id: string;
  itemId: string;
  date: string;
  mode: 'flashcard' | 'quiz';
  correct?: boolean;
  confidence?: 1 | 2 | 3;
}

export interface MarginData {
  version: typeof SCHEMA_VERSION;
  sources: Source[];
  items: Item[];
  attempts: Attempt[];
}

export function uid(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

export function emptyData(): MarginData {
  return { version: SCHEMA_VERSION, sources: [], items: [], attempts: [] };
}

export function splitSentences(text: string): string[] {
  return text
    .replace(/\s*\n\s*/g, ' ')
    .split(/(?<=[.!?])\s+(?=[A-Z"'(“0-9])/)
    .map((s) => s.trim())
    .filter(Boolean);
}

export function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
  } catch {
    return iso;
  }
}
