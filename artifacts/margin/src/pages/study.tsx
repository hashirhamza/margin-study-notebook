import { type ReactNode, useMemo, useRef, useState } from 'react';
import { Link, useSearch } from 'wouter';
import { ArrowRight, Check, Eye, RotateCcw, X } from 'lucide-react';
import { CitationCard, Empty, Meter, PageHeader, Provenance, TypeBadge } from '@/components/bits';
import { type Item, type MarginData } from '@/lib/model';
import { useStore } from '@/lib/store';
import { checkAnswer, type Cloze, clozeFor, prioritise, studyPrompt } from '@/lib/study';
import { cn } from '@/lib/utils';

type Mode = 'flashcard' | 'quiz';

export default function Study() {
  const { data } = useStore();
  const params = new URLSearchParams(useSearch());
  const initialMode = params.get('mode') === 'quiz' ? 'quiz' : 'flashcard';
  const [mode, setMode] = useState<Mode>(initialMode);
  const [course, setCourse] = useState(params.get('course') ?? '');
  const [focus, setFocus] = useState(params.get('focus') ?? 'all');
  const [size, setSize] = useState('10');
  const [session, setSession] = useState<{ mode: Mode; items: Item[]; clozes: Cloze[]; key: number } | null>(null);

  const approved = data.items.filter((i) => i.status === 'approved');
  const courses = Array.from(new Set(data.sources.map((s) => s.course)));
  const pool = approved.filter((i) =>
    (!course || i.citations.some((c) => data.sources.find((s) => s.id === c.sourceId)?.course === course)) &&
    (focus === 'practical' ? ['how-to', 'process', 'system'].includes(i.type) :
      focus === 'recall' ? ['concept', 'terminology'].includes(i.type) : true));
  const ordered = prioritise(pool, data.attempts);
  const clozeable = ordered.map(clozeFor).filter((c): c is Cloze => !!c);
  const n = size === 'all' ? Infinity : Number(size);

  const start = () => {
    setSession({ mode, items: ordered.slice(0, n), clozes: clozeable.slice(0, n), key: Date.now() });
  };

  if (session) {
    return session.mode === 'flashcard' ? (
      <Flashcards key={session.key} items={session.items} data={data} onExit={() => setSession(null)} onAgain={start} />
    ) : (
      <Quiz key={session.key} clozes={session.clozes} data={data} onExit={() => setSession(null)} onAgain={start} />
    );
  }

  const available = mode === 'flashcard' ? pool.length : clozeable.length;

  return (
    <div>
      <PageHeader eyebrow="Study" title="A focused session" lede="Sessions use approved items only. Items you have not studied, or found hardest, come first." />
      {approved.length === 0 ? (
        <Empty
          title="Nothing approved to study"
          body="Approve at least one item in Review. Study sessions never use pending or discarded material."
          action={
            <Link href="/review" className="btn btn-primary">
              Open review
            </Link>
          }
        />
      ) : (
        <div className="rise sheet ruled margin-line max-w-2xl space-y-6 p-6 pl-9">
          <fieldset>
            <legend className="eyebrow mb-3">Mode</legend>
            <div className="grid gap-3 sm:grid-cols-2">
              {(
                [
                  ['flashcard', 'Flashcards', 'See a prompt, recall, reveal the source text, rate your recall.'],
                  ['quiz', 'Cloze quiz', 'Fill the missing term in an exact source sentence. Checked automatically.'],
                ] as const
              ).map(([k, label, desc]) => (
                <label
                  key={k}
                  className={cn('focus-within:ring-2 focus-within:ring-ring cursor-pointer rounded-lg border bg-card p-4 transition-all', mode === k ? 'border-primary shadow-sm' : 'hover:border-primary/40')}
                >
                  <input type="radio" name="mode" value={k} checked={mode === k} onChange={() => setMode(k)} className="sr-only" data-testid={`radio-mode-${k}`} />
                  <span className="font-display text-lg">{label}</span>
                  <span className="mt-1 block text-sm text-muted-foreground">{desc}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <label className="block space-y-1.5">
            <span className="eyebrow">Study focus</span>
            <select className="field" value={focus} onChange={(e) => setFocus(e.target.value)} data-testid="select-study-focus">
              <option value="all">All approved knowledge</option>
              <option value="recall">Concept recall · concepts and terminology</option>
              <option value="practical">Practical how-to · guides, processes and systems</option>
            </select>
          </label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="space-y-1.5">
              <span className="eyebrow">Course</span>
              <select className="field" value={course} onChange={(e) => setCourse(e.target.value)} data-testid="select-study-course">
                <option value="">All courses</option>
                {courses.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1.5">
              <span className="eyebrow">Length</span>
              <select className="field" value={size} onChange={(e) => setSize(e.target.value)} data-testid="select-study-size">
                <option value="5">Up to 5</option>
                <option value="10">Up to 10</option>
                <option value="all">Everything available</option>
              </select>
            </label>
          </div>
          <p className="text-sm text-muted-foreground" data-testid="text-available">
            {available === 0
              ? mode === 'quiz'
                ? `None of the ${pool.length} approved items here has a source sentence containing its title term, so no cloze questions can be made honestly. Try flashcards, or rename an item to the key term its passage uses.`
                : 'No approved items match this course and focus. Approve relevant drafts in Review, or change the filters.'
              : `${Math.min(available, n)} of ${available} available ${mode === 'quiz' ? 'cloze questions' : 'cards'} will be used.${available < 3 ? ' That is a short session; approve more items for variety.' : ''}`}
          </p>
          <button className="btn btn-primary" disabled={available === 0} onClick={start} data-testid="button-start-session">
            Begin session <ArrowRight className="h-4 w-4" />
          </button>
          {available === 0 && <Link href="/review" className="btn btn-outline ml-2">Review source-linked drafts</Link>}
        </div>
      )}
    </div>
  );
}

function Progress({ at, total }: { at: number; total: number }) {
  return (
    <div className="mb-6 flex items-center gap-4">
      <span className="font-mono text-xs tabular-nums text-muted-foreground">
        {Math.min(at + 1, total)} / {total}
      </span>
      <div className="flex-1">
        <Meter value={at / total} label="Session progress" />
      </div>
    </div>
  );
}

function Flashcards({ items, data, onExit, onAgain }: { items: Item[]; data: MarginData; onExit: () => void; onAgain: () => void }) {
  const { recordAttempt } = useStore();
  const [at, setAt] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [ratings, setRatings] = useState<Record<string, 1 | 2 | 3>>({});
  const recorded = useRef(new Set<string>());
  const item = items[at];

  const rate = (c: 1 | 2 | 3) => {
    if (!item || recorded.current.has(item.id)) return;
    recorded.current.add(item.id);
    recordAttempt({ itemId: item.id, mode: 'flashcard', confidence: c, correct: c >= 2 });
    setRatings((r) => ({ ...r, [item.id]: c }));
  };
  const next = () => {
    setRevealed(false);
    setAt((a) => a + 1);
  };

  if (at >= items.length) {
    const vals = Object.values(ratings);
    const tally = [3, 2, 1].map((v) => vals.filter((x) => x === v).length);
    return (
      <Results title="Deck finished" onExit={onExit} onAgain={onAgain}>
        <p className="text-muted-foreground">
          You rated {vals.length} of {items.length} cards.
        </p>
        <dl className="mt-5 grid grid-cols-3 gap-3 text-center">
          {['Recalled easily', 'With effort', 'Did not recall'].map((l, k) => (
            <div key={l} className="rounded-lg border bg-card p-3">
              <dd className="font-display text-3xl">{tally[k]}</dd>
              <dt className="text-xs text-muted-foreground">{l}</dt>
            </div>
          ))}
        </dl>
        <p className="mt-4 text-xs text-muted-foreground">These are your own confidence ratings, not an objective test.</p>
      </Results>
    );
  }

  const rated = ratings[item.id];
  return (
    <div className="mx-auto max-w-2xl">
      <SessionTop label="Flashcards" onExit={onExit} />
      <Progress at={at} total={items.length} />
      <div key={item.id} className="pop sheet ruled margin-line p-6 pl-9 md:p-10 md:pl-12" aria-live="polite">
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <TypeBadge type={item.type} />
          <Provenance kind="prompt" />
        </div>
        <p className="font-display text-2xl leading-snug md:text-[1.75rem]">{studyPrompt(item)}</p>
        <p className="mt-2 text-sm text-muted-foreground">Item: {item.title}</p>
        {!revealed ? (
          <button className="btn btn-primary mt-8" onClick={() => setRevealed(true)} data-testid="button-reveal" autoFocus>
            <Eye className="h-4 w-4" /> Reveal answer
          </button>
        ) : (
          <div className="pop mt-8 space-y-3 border-t pt-6">
            <div className="flex items-center gap-2">
              <span className="eyebrow">Answer</span>
              <Provenance kind={item.userEdited ? 'edited' : 'source'} />
            </div>
            {item.userEdited && <p className="font-read whitespace-pre-line leading-relaxed">{item.body}</p>}
            {item.citations.map((c, k) => (
              <CitationCard key={k} citation={c} sources={data.sources} itemId={item.id} />
            ))}
            <div className="pt-4">
              <p className="eyebrow mb-2">How well did you recall it?</p>
              <div className="flex flex-wrap gap-2" role="group" aria-label="Rate recall">
                {(
                  [
                    [1, 'Did not recall'],
                    [2, 'With effort'],
                    [3, 'Easily'],
                  ] as const
                ).map(([v, l]) => (
                  <button
                    key={v}
                    disabled={!!rated}
                    aria-pressed={rated === v}
                    onClick={() => rate(v)}
                    data-testid={`button-rate-${v}`}
                    className={cn('btn btn-outline', rated === v && 'border-primary bg-secondary opacity-100')}
                  >
                    {l}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
      <div className="mt-5 flex justify-end">
        <button className="btn btn-primary" disabled={!rated} onClick={next} data-testid="button-next-card">
          {at + 1 === items.length ? 'Finish' : 'Next card'} <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

function Quiz({ clozes, data, onExit, onAgain }: { clozes: Cloze[]; data: MarginData; onExit: () => void; onAgain: () => void }) {
  const { recordAttempt } = useStore();
  const [at, setAt] = useState(0);
  const [input, setInput] = useState('');
  const [results, setResults] = useState<Record<string, { given: string; ok: boolean }>>({});
  const recorded = useRef(new Set<string>());
  const q = clozes[at];
  const items = useMemo(() => new Map(data.items.map((i) => [i.id, i])), [data.items]);

  const check = () => {
    if (!q || recorded.current.has(q.itemId) || !input.trim()) return;
    recorded.current.add(q.itemId);
    const ok = checkAnswer(input, q.answer);
    recordAttempt({ itemId: q.itemId, mode: 'quiz', correct: ok });
    setResults((r) => ({ ...r, [q.itemId]: { given: input, ok } }));
  };

  if (at >= clozes.length) {
    const vals = Object.values(results);
    const right = vals.filter((v) => v.ok).length;
    return (
      <Results title={`${right} of ${clozes.length} correct`} onExit={onExit} onAgain={onAgain}>
        <ul className="mt-4 space-y-3">
          {clozes.map((c) => {
            const r = results[c.itemId];
            return (
              <li key={c.itemId} className="flex gap-3 text-sm">
                {r?.ok ? <Check className="mt-0.5 h-4 w-4 shrink-0 text-[hsl(var(--sage))]" /> : <X className="mt-0.5 h-4 w-4 shrink-0 text-destructive" />}
                <span className="font-read">
                  <Link href={`/library/${c.itemId}`} className="font-medium hover:underline underline-offset-4">
                    {items.get(c.itemId)?.title ?? c.answer}
                  </Link>{' '}
                  <span className="text-muted-foreground">
                    answer &ldquo;{c.answer}&rdquo;{r && !r.ok ? `, you wrote “${r.given}”` : ''}
                  </span>
                </span>
              </li>
            );
          })}
        </ul>
        <p className="mt-4 text-xs text-muted-foreground">Accuracy on these questions only. It is a study signal, not a measure of mastery.</p>
      </Results>
    );
  }

  const r = results[q.itemId];
  return (
    <div className="mx-auto max-w-2xl">
      <SessionTop label="Cloze quiz" onExit={onExit} />
      <Progress at={at} total={clozes.length} />
      <form
        key={q.itemId}
        className="pop sheet ruled margin-line p-6 pl-9 md:p-10 md:pl-12"
        onSubmit={(e) => {
          e.preventDefault();
          if (r) {
            setInput('');
            setAt((a) => a + 1);
          } else check();
        }}
      >
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <Provenance kind="source" />
          <span className="text-xs text-muted-foreground">Exact source sentence, one term removed</span>
        </div>
        <p className="font-read text-xl leading-9">
          {q.before}
          <span className={cn('mx-1 inline-block min-w-[6ch] border-b-2 px-1 text-center font-medium', r ? (r.ok ? 'border-[hsl(var(--sage))] text-[hsl(var(--sage))]' : 'border-destructive text-destructive') : 'border-[hsl(var(--margin-red))]')}>
            {r ? q.answer : '   '}
          </span>
          {q.after}
        </p>
        <p className="mt-3 font-mono text-xs text-muted-foreground">
          Hint: starts with &ldquo;{q.answer.charAt(0).toUpperCase()}&rdquo;, {q.answer.replace(/\s/g, '').length} letters{q.answer.includes(' ') ? `, ${q.answer.split(/\s+/).length} words` : ''}
        </p>
        <label className="mt-6 block space-y-1.5">
          <span className="eyebrow">Missing term</span>
          <input className="field text-lg" value={input} disabled={!!r} onChange={(e) => setInput(e.target.value)} autoFocus autoComplete="off" data-testid="input-cloze-answer" />
        </label>
        {r && (
          <div className="pop mt-4" role="status">
            <p className={cn('font-medium', r.ok ? 'text-[hsl(var(--sage))]' : 'text-destructive')}>{r.ok ? 'Correct.' : `Not quite. The source says “${q.answer}”.`}</p>
            <div className="mt-3">
              <CitationCard citation={q.citation} sources={data.sources} itemId={q.itemId} />
            </div>
          </div>
        )}
        <div className="mt-6 flex justify-end">
          {r ? (
            <button type="submit" className="btn btn-primary" data-testid="button-next-question">
              {at + 1 === clozes.length ? 'See results' : 'Next question'} <ArrowRight className="h-4 w-4" />
            </button>
          ) : (
            <button type="submit" className="btn btn-primary" disabled={!input.trim()} data-testid="button-check-answer">
              Check answer
            </button>
          )}
        </div>
      </form>
    </div>
  );
}

function SessionTop({ label, onExit }: { label: string; onExit: () => void }) {
  return (
    <div className="mb-4 flex items-center justify-between">
      <p className="eyebrow">{label}</p>
      <button className="btn btn-ghost btn-sm" onClick={onExit} data-testid="button-exit-session">
        End session
      </button>
    </div>
  );
}

function Results({ title, children, onExit, onAgain }: { title: string; children: ReactNode; onExit: () => void; onAgain: () => void }) {
  return (
    <div className="pop mx-auto max-w-2xl sheet ruled margin-line p-8 pl-11">
      <p className="eyebrow">Session complete</p>
      <h1 className="font-display mt-1 text-3xl font-medium">{title}</h1>
      <div className="mt-3">{children}</div>
      <div className="mt-8 flex flex-wrap gap-2">
        <button className="btn btn-primary" onClick={onAgain} data-testid="button-study-again">
          <RotateCcw className="h-4 w-4" /> Another session
        </button>
        <button className="btn btn-outline" onClick={onExit}>
          Change settings
        </button>
        <Link href="/understanding" className="btn btn-ghost">
          See understanding
        </Link>
      </div>
    </div>
  );
}
