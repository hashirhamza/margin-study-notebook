import { type Item, type ItemType, type Source, splitSentences, uid } from './model';

export interface Block {
  heading: string;
  kind: 'heading' | 'para' | 'list' | 'olist';
  text: string;
  start: number;
  end: number;
  line: number;
}

export function normalizeText(text: string): string {
  return text.replace(/\r\n?/g, '\n').replace(/\t/g, '  ').trim();
}

/** Splits text into headings, paragraphs and lists. Every non-blank line belongs to exactly one block. */
export function splitBlocks(text: string): Block[] {
  const blocks: Block[] = [];
  const lines = text.split('\n');
  let offset = 0;
  let heading = '';
  let cur: { start: number; line: number } | null = null;

  const flush = (endOffset: number) => {
    if (!cur) return;
    const raw = text.slice(cur.start, endOffset).replace(/\s+$/, '');
    const nonEmpty = raw.split('\n').filter((l) => l.trim());
    let kind: Block['kind'] = 'para';
    if (nonEmpty.length > 0 && nonEmpty.every((l) => /^\s*\d+[.)]\s+/.test(l))) kind = 'olist';
    else if (nonEmpty.length > 0 && nonEmpty.every((l) => /^\s*[-*+]\s+/.test(l))) kind = 'list';
    blocks.push({ heading, kind, text: raw, start: cur.start, end: cur.start + raw.length, line: cur.line });
    cur = null;
  };

  lines.forEach((ln, i) => {
    const lineStart = offset;
    offset += ln.length + 1;
    const h = /^\s{0,3}#{1,6}\s+(.+?)\s*#*\s*$/.exec(ln);
    if (h) {
      flush(lineStart);
      heading = h[1].trim();
      blocks.push({ heading, kind: 'heading', text: ln, start: lineStart, end: lineStart + ln.length, line: i + 1 });
      return;
    }
    if (ln.trim() === '') {
      flush(lineStart);
      return;
    }
    if (!cur) cur = { start: lineStart, line: i + 1 };
  });
  flush(text.length);
  return blocks;
}

const DEF_RE = /^(?:The |A |An )?([A-Z][A-Za-z0-9'’\- ]{1,48}?)\s+(is|are|refers to|means|describes)\s+(.*)$/;

function cap(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function firstWords(s: string, n = 7) {
  const w = s.replace(/^\s*(\d+[.)]|[-*+])\s+/, '').split(/\s+/);
  return w.slice(0, n).join(' ').replace(/[.,;:]$/, '') + (w.length > n ? '…' : '');
}

interface Detected {
  type: ItemType;
  title: string;
}

function detect(block: Block): Detected {
  const heading = block.heading;
  if (block.kind === 'olist') return { type: 'how-to', title: heading || `Steps: ${firstWords(block.text, 5)}` };
  if (block.kind === 'list') {
    const t: ItemType = /system|parts|components|structure/i.test(heading) ? 'system' : 'concept';
    return { type: t, title: heading || firstWords(block.text) };
  }
  const sentences = splitSentences(block.text);
  const first = sentences[0] ?? block.text;
  const m = DEF_RE.exec(first);
  if (m) {
    const verb = m[2];
    const rest = m[3];
    const isDef = verb !== 'is' && verb !== 'are' ? true : /^(the|a|an|defined|called|known)\b/i.test(rest);
    if (isDef) {
      const term = cap(m[1].trim());
      let type: ItemType = /refers to|means/.test(verb) || /^(defined|called|known)/i.test(rest) ? 'terminology' : 'concept';
      if (/consists of|composed of|made up of/i.test(block.text)) type = 'system';
      return { type, title: term };
    }
  }
  if (/\?\s*$/.test(first)) return { type: 'question', title: first.length > 120 ? first.slice(0, 117) + '…' : first };
  if (/\b(process|stages?|phases?|first,|then,|finally,|cycle)\b/i.test(block.text)) return { type: 'process', title: heading || firstWords(first) };
  if (/\b(system|consists of|composed of|made up of|components?)\b/i.test(block.text)) return { type: 'system', title: heading || firstWords(first) };
  return { type: 'concept', title: heading || firstWords(first) };
}

/** Deterministic, source-based extraction. One reviewable item per content block — nothing dropped. */
export function extractItems(source: Source, tags: string[] = []): Item[] {
  const blocks = splitBlocks(source.text);
  const perHeading = new Map<string, number>();
  const titleCount = new Map<string, number>();
  const now = new Date().toISOString();
  const items: Item[] = [];
  for (const b of blocks) {
    if (b.kind === 'heading') continue;
    const n = (perHeading.get(b.heading) ?? 0) + 1;
    perHeading.set(b.heading, n);
    const d = detect(b);
    const tc = (titleCount.get(d.title) ?? 0) + 1;
    titleCount.set(d.title, tc);
    const kindLabel = b.kind === 'para' ? 'Paragraph' : b.kind === 'olist' ? 'Numbered list' : 'List';
    items.push({
      id: uid(),
      title: tc > 1 ? `${d.title} (${tc})` : d.title,
      type: d.type,
      body: b.text,
      tags: [...tags],
      status: 'pending',
      citations: [
        {
          sourceId: source.id,
          excerpt: b.text,
          locator: `${b.heading ? `§ ${b.heading} · ` : ''}${kindLabel} ${n} · line ${b.line}`,
        },
      ],
      createdAt: now,
    });
  }
  return items;
}

export function parseSteps(text: string): string[] {
  return text
    .split('\n')
    .filter((l) => l.trim())
    .map((l) => l.replace(/^\s*(\d+[.)]|[-*+])\s+/, '').trim());
}
