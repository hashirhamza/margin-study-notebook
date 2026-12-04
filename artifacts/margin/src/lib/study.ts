import { type Attempt, type Citation, type Item, splitSentences } from './model';

export function studyPrompt(item: Item): string {
  const t = item.title;
  switch (item.type) {
    case 'concept':
      return `What is ${t.toLowerCase()}, and why does it matter?`;
    case 'terminology':
      return `Define “${t}” in your own words.`;
    case 'system':
      return `What are the parts of ${t.toLowerCase()}, and how do they relate?`;
    case 'process':
      return `Walk through ${t.toLowerCase()} in order.`;
    case 'how-to':
      return `What are the steps for “${t}”, in order?`;
    case 'question':
      return t;
  }
}

export interface Cloze {
  itemId: string;
  before: string;
  after: string;
  answer: string;
  citation: Citation;
}

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export function clozeFor(item: Item): Cloze | null {
  const term = item.title.replace(/\s*\(\d+\)$/, '').trim();
  if (item.type === 'question' || term.length < 3 || term.split(/\s+/).length > 4) return null;
  const re = new RegExp(`\\b(${esc(term)})\\b`, 'i');
  for (const c of item.citations) {
    for (const s of splitSentences(c.excerpt)) {
      const m = re.exec(s);
      if (m && s.length < 360 && s.length > term.length + 12) {
        return { itemId: item.id, before: s.slice(0, m.index), after: s.slice(m.index + m[0].length), answer: m[0], citation: c };
      }
    }
  }
  return null;
}

const norm = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9 ]/g, ' ')
    .replace(/\s+/g, ' ')
    .replace(/^(the|a|an) /, '')
    .trim();

export function checkAnswer(input: string, answer: string): boolean {
  const a = norm(input);
  const b = norm(answer);
  if (!a) return false;
  return a === b || a.replace(/s$/, '') === b.replace(/s$/, '');
}

export type UnderstandingState = 'unstudied' | 'shaky' | 'building' | 'steady';
export const STATE_LABEL: Record<UnderstandingState, string> = {
  unstudied: 'Not yet studied',
  shaky: 'Shaky',
  building: 'Building',
  steady: 'Steady',
};

export interface ItemStats {
  total: number;
  quizN: number;
  quizCorrect: number;
  cardN: number;
  avgConfidence: number | null;
  score: number | null;
  state: UnderstandingState;
  last: string | null;
}

export function statsFor(itemId: string, attempts: Attempt[]): ItemStats {
  const mine = attempts.filter((a) => a.itemId === itemId).sort((a, b) => a.date.localeCompare(b.date));
  const quiz = mine.filter((a) => a.mode === 'quiz');
  const cards = mine.filter((a) => a.mode === 'flashcard' && a.confidence);
  const recent = mine.slice(-5);
  const vals = recent.map((a) => (a.mode === 'quiz' ? (a.correct ? 1 : 0) : ((a.confidence ?? 1) - 1) / 2));
  const score = vals.length ? vals.reduce((x, y) => x + y, 0) / vals.length : null;
  const state: UnderstandingState = score === null ? 'unstudied' : score < 0.5 ? 'shaky' : score < 0.8 ? 'building' : 'steady';
  return {
    total: mine.length,
    quizN: quiz.length,
    quizCorrect: quiz.filter((a) => a.correct).length,
    cardN: cards.length,
    avgConfidence: cards.length ? cards.reduce((n, a) => n + (a.confidence ?? 0), 0) / cards.length : null,
    score,
    state,
    last: mine.length ? mine[mine.length - 1].date : null,
  };
}

/** Unstudied first, then weakest, then least recent. */
export function prioritise(items: Item[], attempts: Attempt[]): Item[] {
  const rank: Record<UnderstandingState, number> = { unstudied: 0, shaky: 1, building: 2, steady: 3 };
  return [...items]
    .map((i) => ({ i, s: statsFor(i.id, attempts) }))
    .sort((a, b) => rank[a.s.state] - rank[b.s.state] || (a.s.last ?? '').localeCompare(b.s.last ?? ''))
    .map((x) => x.i);
}
