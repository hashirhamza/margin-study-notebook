import { useMemo } from 'react';
import { Link } from 'wouter';
import { ArrowRight, FilePlus2, Inbox, Lock } from 'lucide-react';
import { Meter, TypeBadge } from '@/components/bits';
import { ImportButton } from '@/components/portability';
import { EngineeringGuide } from '@/components/engineering-guide';
import { formatDate } from '@/lib/model';
import { useStore } from '@/lib/store';
import { prioritise, statsFor } from '@/lib/study';

export default function Overview() {
  const { data } = useStore();
  const approved = data.items.filter((i) => i.status === 'approved');
  const pending = data.items.filter((i) => i.status === 'pending');
  const lastAttempt = data.attempts.length ? data.attempts[data.attempts.length - 1] : null;
  const next = useMemo(() => prioritise(approved, data.attempts).slice(0, 4), [approved, data.attempts]);
  const studied = approved.filter((i) => statsFor(i.id, data.attempts).total > 0).length;

  const courses = useMemo(() => {
    const m = new Map<string, { sources: number; approved: number; studied: number }>();
    for (const s of data.sources) {
      const c = m.get(s.course) ?? { sources: 0, approved: 0, studied: 0 };
      c.sources++;
      m.set(s.course, c);
    }
    for (const i of approved) {
      const src = data.sources.find((s) => s.id === i.citations[0]?.sourceId);
      if (!src) continue;
      const c = m.get(src.course)!;
      c.approved++;
      if (statsFor(i.id, data.attempts).total) c.studied++;
    }
    return Array.from(m.entries());
  }, [data, approved]);

  const today = new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });

  return (
    <div>
      <section className="rise mb-10">
        <p className="eyebrow mb-3">{today}</p>
        <h1 className="font-display max-w-3xl text-4xl font-medium leading-[1.08] tracking-tight md:text-[3.4rem]">
          Understand your own material, <span className="italic text-[hsl(var(--margin-red))]">line by line.</span>
        </h1>
        <p className="mt-4 max-w-xl leading-relaxed text-muted-foreground">
          Turn source passages into practical guides and concept recall. Drafts wait for your approval, source excerpts stay visible, and your study material is saved privately to your account.
        </p>
      </section>

      <EngineeringGuide />

      <dl className="rise mb-10 grid grid-cols-2 gap-px overflow-hidden rounded-lg border bg-border md:grid-cols-4" style={{ animationDelay: '80ms' }}>
        {[
          ['Sources', data.sources.length, '/sources'],
          ['Approved items', approved.length, '/library'],
          ['Waiting for review', pending.length, '/review'],
          ['Study attempts', data.attempts.length, '/understanding'],
        ].map(([k, v, href]) => (
          <Link key={k as string} href={href as string} className="focus-ring group bg-card px-5 py-4 transition-colors hover:bg-[hsl(44_60%_99%)]" data-testid={`stat-${(k as string).split(' ')[0].toLowerCase()}`}>
            <dt className="eyebrow">{k}</dt>
            <dd className="font-display mt-1 text-3xl tabular-nums transition-transform group-hover:translate-x-0.5">{v}</dd>
          </Link>
        ))}
      </dl>

      <div className="grid gap-5 md:grid-cols-[1.35fr_1fr]">
        <section className="rise sheet ruled margin-line p-6 pl-8" style={{ animationDelay: '140ms' }} aria-labelledby="resume-h">
          <p className="eyebrow">Resume</p>
          <h2 id="resume-h" className="font-display mt-1 text-2xl font-medium">
            {approved.length === 0 ? 'Nothing approved to study yet' : lastAttempt ? 'Pick up where you left off' : 'Start your first session'}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {lastAttempt
              ? `Last studied ${formatDate(lastAttempt.date)} · ${studied} of ${approved.length} approved items attempted.`
              : approved.length
                ? `${approved.length} approved items are ready. Unstudied items come first.`
                : 'Approve items in Review and they will appear here.'}
          </p>
          {next.length > 0 && (
            <ul className="mt-5 space-y-2">
              {next.map((i) => {
                const s = statsFor(i.id, data.attempts);
                return (
                  <li key={i.id}>
                    <Link href={`/library/${i.id}`} className="focus-ring group flex items-center gap-3 rounded-md py-1.5" data-testid={`link-next-${i.id}`}>
                      <TypeBadge type={i.type} />
                      <span className="font-read flex-1 truncate group-hover:underline underline-offset-4">{i.title}</span>
                      <span className="font-mono text-[0.7rem] text-muted-foreground">{s.total ? `${s.total} tries` : 'new'}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
          <div className="mt-6 flex flex-wrap gap-2">
            {approved.length > 0 ? (
              <>
                <Link href="/study?mode=flashcard" className="btn btn-primary" data-testid="button-resume-flashcards">
                  Flashcards <ArrowRight className="h-4 w-4" />
                </Link>
                <Link href="/study?mode=quiz" className="btn btn-outline" data-testid="button-resume-quiz">
                  Cloze quiz
                </Link>
              </>
            ) : (
              <Link href="/review" className="btn btn-primary">
                Go to review <ArrowRight className="h-4 w-4" />
              </Link>
            )}
          </div>
        </section>

        <div className="flex flex-col gap-5">
          <section className="rise sheet p-6" style={{ animationDelay: '200ms' }} aria-labelledby="review-h">
            <div className="flex items-start justify-between">
              <div>
                <p className="eyebrow">Review queue</p>
                <h2 id="review-h" className="font-display mt-1 text-2xl font-medium">
                  {pending.length} {pending.length === 1 ? 'passage' : 'passages'} waiting
                </h2>
              </div>
              <Inbox className="h-5 w-5 text-[hsl(var(--margin-red))]" />
            </div>
            <p className="mt-1 text-sm text-muted-foreground">Nothing enters your library until you approve it.</p>
            <Link href="/review" className="btn btn-outline mt-4" data-testid="button-open-review">
              {pending.length ? 'Review now' : 'Open review'}
            </Link>
          </section>
          <section className="rise sheet p-6" style={{ animationDelay: '260ms' }} aria-labelledby="add-h">
            <p className="eyebrow">Add material</p>
            <h2 id="add-h" className="font-display mt-1 text-xl font-medium">
              Paste notes or open a .txt / .md file
            </h2>
            <div className="mt-4 flex flex-wrap gap-2">
              <Link href="/sources?new=1" className="btn btn-primary" data-testid="button-add-source">
                <FilePlus2 className="h-4 w-4" /> Add source
              </Link>
              <ImportButton />
            </div>
          </section>
        </div>
      </div>

      <section className="rise mt-10" style={{ animationDelay: '320ms' }} aria-labelledby="courses-h">
        <div className="mb-4 flex items-baseline justify-between">
          <h2 id="courses-h" className="font-display text-2xl font-medium">
            Courses
          </h2>
          <Link href="/understanding" className="text-sm text-primary underline-offset-4 hover:underline">
            Full progress
          </Link>
        </div>
        {courses.length === 0 ? (
          <p className="text-sm text-muted-foreground">No sources yet. Add one to start a course.</p>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {courses.map(([name, c]) => (
              <Link key={name} href={`/library?course=${encodeURIComponent(name)}`} className="sheet lift focus-ring block p-5" data-testid={`card-course-${name}`}>
                <p className="font-display text-lg">{name}</p>
                <p className="mb-3 mt-0.5 font-mono text-[0.7rem] text-muted-foreground">
                  {c.sources} sources · {c.approved} approved · {c.studied} attempted
                </p>
                <Meter value={c.approved ? c.studied / c.approved : 0} label={`${name} items attempted`} />
              </Link>
            ))}
          </div>
        )}
      </section>

      <section className="rise mt-10" style={{ animationDelay: '380ms' }} aria-labelledby="recent-h">
        <h2 id="recent-h" className="font-display mb-4 text-2xl font-medium">
          Recent sources
        </h2>
        <ul className="divide-y rounded-lg border bg-card">
          {data.sources.slice(0, 5).map((s) => (
            <li key={s.id}>
              <Link href={`/sources/${s.id}`} className="focus-ring group flex flex-wrap items-center gap-x-4 gap-y-1 px-5 py-3.5 hover:bg-[hsl(44_60%_99%)]" data-testid={`link-source-${s.id}`}>
                <span className="font-read flex-1 group-hover:underline underline-offset-4">{s.title}</span>
                {s.isDemo && <span className="rounded border px-1.5 font-mono text-[0.62rem] uppercase tracking-wider text-muted-foreground">Demo</span>}
                <span className="text-xs text-muted-foreground">{s.course}</span>
              </Link>
            </li>
          ))}
          {data.sources.length === 0 && <li className="px-5 py-4 text-sm text-muted-foreground">No sources yet.</li>}
        </ul>
      </section>

      <p className="mt-10 flex items-start gap-2 text-xs leading-relaxed text-muted-foreground">
        <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" />
        <span>
          Saved in PostgreSQL under your signed-in account. Signed-out visitors cannot access your notebook. Download a full JSON copy for safekeeping.{' '}
          <Link href="/settings" className="underline underline-offset-4">
            Privacy and backups
          </Link>
        </span>
      </p>
    </div>
  );
}
