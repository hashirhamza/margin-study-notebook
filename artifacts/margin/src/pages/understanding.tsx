import { Link } from 'wouter';
import { Empty, Meter, PageHeader, TypeBadge } from '@/components/bits';
import { formatDate } from '@/lib/model';
import { useStore } from '@/lib/store';
import { STATE_LABEL, statsFor, type UnderstandingState } from '@/lib/study';

const TONE: Record<UnderstandingState, string> = {
  unstudied: 'hsl(var(--muted-foreground) / .45)',
  shaky: 'hsl(var(--margin-red))',
  building: 'hsl(var(--chart-3))',
  steady: 'hsl(var(--sage))',
};

export default function Understanding() {
  const { data } = useStore();
  const approved = data.items.filter((i) => i.status === 'approved');
  const rows = approved.map((i) => ({ i, s: statsFor(i.id, data.attempts), course: data.sources.find((s) => s.id === i.citations[0]?.sourceId)?.course ?? '' }));
  const byState = (['unstudied', 'shaky', 'building', 'steady'] as UnderstandingState[]).map((st) => ({ st, n: rows.filter((r) => r.s.state === st).length }));
  const quiz = data.attempts.filter((a) => a.mode === 'quiz' && approved.some((i) => i.id === a.itemId));
  const cards = data.attempts.filter((a) => a.mode === 'flashcard' && a.confidence && approved.some((i) => i.id === a.itemId));
  const acc = quiz.length ? quiz.filter((a) => a.correct).length / quiz.length : null;
  const conf = cards.length ? cards.reduce((n, a) => n + (a.confidence ?? 0), 0) / cards.length : null;
  const courses = Array.from(new Set(rows.map((r) => r.course)));
  const recent = [...data.attempts].reverse().slice(0, 12);

  return (
    <div>
      <PageHeader
        eyebrow="Understanding"
        title="Where you stand, honestly"
        lede="Everything here is counted from your actual study attempts on approved items. Quiz accuracy and self-rated confidence are study signals, not an objective measure of mastery."
      />
      {approved.length === 0 ? (
        <Empty title="No approved items yet" body="Progress appears once you approve items and study them." action={<Link href="/review" className="btn btn-primary">Open review</Link>} />
      ) : (
        <>
          <section className="rise sheet mb-6 p-6" aria-labelledby="dist-h">
            <h2 id="dist-h" className="eyebrow mb-4">
              {approved.length} approved items by recent results
            </h2>
            <div className="mb-5 flex h-3 overflow-hidden rounded-full bg-muted" role="img" aria-label={byState.map((b) => `${STATE_LABEL[b.st]} ${b.n}`).join(', ')}>
              {byState.map((b) => (
                <span key={b.st} style={{ flexGrow: b.n, background: TONE[b.st] }} />
              ))}
            </div>
            <dl className="grid grid-cols-2 gap-4 md:grid-cols-4">
              {byState.map((b) => (
                <div key={b.st} data-testid={`stat-state-${b.st}`}>
                  <dt className="flex items-center gap-2 text-sm text-muted-foreground">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ background: TONE[b.st] }} />
                    {STATE_LABEL[b.st]}
                  </dt>
                  <dd className="font-display text-3xl tabular-nums">{b.n}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
              State uses your last five attempts per item: a correct quiz answer counts 1, a flashcard rated &ldquo;easily&rdquo; 1, &ldquo;with effort&rdquo; 0.5, &ldquo;did not recall&rdquo; 0. Below 0.5 is shaky, below 0.8 building, otherwise steady.
            </p>
          </section>

          <div className="mb-6 grid gap-4 md:grid-cols-2">
            <section className="rise sheet p-6">
              <h2 className="eyebrow">Quiz accuracy</h2>
              <p className="font-display mt-1 text-4xl tabular-nums">{acc === null ? '–' : `${(acc * 100).toFixed(1)}%`}</p>
              <p className="mt-1 text-sm text-muted-foreground">{quiz.length ? `${quiz.filter((a) => a.correct).length} correct of ${quiz.length} cloze answers` : 'No quiz answers yet.'}</p>
            </section>
            <section className="rise sheet p-6">
              <h2 className="eyebrow">Self-rated recall confidence</h2>
              <p className="font-display mt-1 text-4xl tabular-nums">{conf === null ? '–' : `${conf.toFixed(2)} / 3`}</p>
              <p className="mt-1 text-sm text-muted-foreground">{cards.length ? `Average of ${cards.length} flashcard ratings. Self-reported.` : 'No flashcard ratings yet.'}</p>
            </section>
          </div>

          {courses.map((c) => {
            const cr = rows.filter((r) => r.course === c);
            const studied = cr.filter((r) => r.s.total > 0).length;
            return (
              <section key={c} className="rise mb-6" aria-labelledby={`c-${c}`}>
                <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
                  <h2 id={`c-${c}`} className="font-display text-2xl">
                    {c}
                  </h2>
                  <span className="font-mono text-xs text-muted-foreground">
                    {studied} of {cr.length} attempted
                  </span>
                </div>
                <ul className="divide-y rounded-lg border bg-card">
                  {cr.map(({ i, s }) => (
                    <li key={i.id}>
                      <Link href={`/library/${i.id}`} className="focus-ring grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-2 px-5 py-3 hover:bg-[hsl(44_60%_99%)] md:grid-cols-[1fr_140px_180px]">
                        <span className="flex min-w-0 items-center gap-2">
                          <TypeBadge type={i.type} />
                          <span className="font-read truncate">{i.title}</span>
                        </span>
                        <span className="text-right text-sm md:text-left" style={{ color: s.state === 'unstudied' ? undefined : TONE[s.state] }}>
                          {STATE_LABEL[s.state]}
                        </span>
                        <span className="col-span-2 flex items-center gap-3 md:col-span-1">
                          <span className="flex-1">
                            <Meter value={s.score ?? 0} tone={TONE[s.state]} label={`${i.title} recent result`} />
                          </span>
                          <span className="w-14 text-right font-mono text-[0.68rem] text-muted-foreground">{s.total} tries</span>
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}

          <section className="rise mt-10" aria-labelledby="recent-h">
            <h2 id="recent-h" className="font-display mb-3 text-2xl">
              Recent attempts
            </h2>
            {recent.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No study attempts recorded yet.{' '}
                <Link href="/study" className="text-primary underline underline-offset-4">
                  Start a session
                </Link>
              </p>
            ) : (
              <ul className="space-y-1 font-mono text-xs text-muted-foreground">
                {recent.map((a) => (
                  <li key={a.id} className="flex gap-4">
                    <span className="w-28 shrink-0">{formatDate(a.date)}</span>
                    <span className="flex-1 truncate text-foreground/80">{data.items.find((i) => i.id === a.itemId)?.title ?? 'Removed item'}</span>
                    <span>{a.mode === 'quiz' ? (a.correct ? 'quiz correct' : 'quiz missed') : `card ${a.confidence}/3`}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </div>
  );
}
