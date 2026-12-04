import { useState } from 'react';
import { Link, useLocation, useParams } from 'wouter';
import { ArrowLeft, Pencil, RotateCcw, Trash2 } from 'lucide-react';
import { CitationCard, Confirm, Empty, Meter, Provenance, Tags, TypeBadge } from '@/components/bits';
import { ItemEditor } from '@/components/item-editor';
import { useToast } from '@/hooks/use-toast';
import { formatDate } from '@/lib/model';
import { useStore } from '@/lib/store';
import { STATE_LABEL, statsFor, studyPrompt } from '@/lib/study';

export default function ItemDetail() {
  const { id } = useParams<{ id: string }>();
  const { data, setStatus } = useStore();
  const { toast } = useToast();
  const [, nav] = useLocation();
  const [editing, setEditing] = useState(false);
  const item = data.items.find((i) => i.id === id);

  if (!item || item.status === 'discarded') {
    return <Empty title="Item not available" body="It may have been discarded, merged or removed with its source." action={<Link href="/library" className="btn btn-primary">Back to library</Link>} />;
  }
  const s = statsFor(item.id, data.attempts);
  const history = data.attempts.filter((a) => a.itemId === item.id).slice(-8).reverse();
  const related = data.items.filter((i) => i.status === 'approved' && i.id !== item.id && i.tags.some((t) => item.tags.includes(t))).slice(0, 5);

  return (
    <div>
      <Link href={item.status === 'approved' ? '/library' : '/review'} className="focus-ring mb-6 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" /> {item.status === 'approved' ? 'Library' : 'Review'}
      </Link>
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_260px]">
        <article className="rise min-w-0">
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <TypeBadge type={item.type} />
            {item.status === 'pending' && <span className="font-mono text-[0.65rem] uppercase text-[hsl(var(--margin-red))]">Pending review</span>}
            {item.isDemo && <Provenance kind="demo" />}
            {item.mergedFrom && <Provenance kind="merged" />}
          </div>
          <h1 className="font-display text-3xl font-medium leading-tight md:text-[2.4rem]">{item.title}</h1>
          <div className="mt-3">
            <Tags tags={item.tags} />
          </div>

          {item.userEdited && (
            <section className="mt-8">
              <div className="mb-2 flex items-center gap-2">
                <Provenance kind="edited" />
                <span className="text-xs text-muted-foreground">Your wording. The original passages are below.</span>
              </div>
              <p className="font-read whitespace-pre-line text-[1.05rem] leading-8">{item.body}</p>
            </section>
          )}

          <section className="mt-8" aria-labelledby="facts-h">
            <div className="mb-3 flex items-center gap-2">
              <h2 id="facts-h" className="eyebrow">
                From your sources
              </h2>
              <Provenance kind="source" />
            </div>
            <div className="space-y-3">
              {item.citations.map((c, k) => (
                <CitationCard key={k} citation={c} sources={data.sources} itemId={item.id} />
              ))}
            </div>
          </section>

          <section className="mt-8 rounded-lg border border-dashed border-[hsl(356_45%_42%/.35)] p-5" aria-labelledby="prompt-h">
            <div className="mb-2 flex items-center gap-2">
              <h2 id="prompt-h" className="eyebrow">
                Study prompt
              </h2>
              <Provenance kind="prompt" />
            </div>
            <p className="font-display text-lg italic">{studyPrompt(item)}</p>
            <p className="mt-2 text-xs text-muted-foreground">A question template based on the item type. The answer is the quoted source text above.</p>
          </section>

          <div className="mt-8 flex flex-wrap gap-2">
            <button className="btn btn-outline" onClick={() => setEditing(true)} data-testid="button-edit-item">
              <Pencil className="h-4 w-4" /> Edit
            </button>
            {item.status === 'approved' && (
              <button
                className="btn btn-ghost"
                data-testid="button-return-review"
                onClick={() => {
                  setStatus([item.id], 'pending');
                  toast({ title: 'Returned to review', description: 'It leaves the library and study until approved again.' });
                  nav('/review');
                }}
              >
                <RotateCcw className="h-4 w-4" /> Return to review
              </button>
            )}
            <Confirm
              trigger={
                <button className="btn btn-danger" data-testid="button-discard-item">
                  <Trash2 className="h-4 w-4" /> Discard
                </button>
              }
              title="Discard this item?"
              description="It will be excluded from the library, summaries and study. You can restore it from the Discarded list in Review."
              confirmLabel="Discard"
              onConfirm={() => {
                setStatus([item.id], 'discarded');
                nav('/library');
              }}
            />
          </div>
        </article>

        <aside className="rise space-y-5" style={{ animationDelay: '100ms' }}>
          <section className="sheet p-5" aria-labelledby="hist-h">
            <h2 id="hist-h" className="eyebrow mb-3">
              Your study record
            </h2>
            {s.total === 0 ? (
              <p className="text-sm text-muted-foreground">Not studied yet.</p>
            ) : (
              <>
                <p className="font-display text-xl">{STATE_LABEL[s.state]}</p>
                <div className="my-3">
                  <Meter value={s.score ?? 0} label="Recent self-reported and quiz results" />
                </div>
                <dl className="space-y-1 text-sm">
                  <div className="flex justify-between">
                    <dt className="text-muted-foreground">Quiz</dt>
                    <dd className="font-mono">{s.quizN ? `${s.quizCorrect}/${s.quizN} correct` : '–'}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-muted-foreground">Avg. confidence</dt>
                    <dd className="font-mono">{s.avgConfidence ? `${s.avgConfidence.toFixed(1)} / 3` : '–'}</dd>
                  </div>
                </dl>
                <ul className="mt-4 space-y-1 border-t pt-3 font-mono text-[0.7rem] text-muted-foreground">
                  {history.map((a) => (
                    <li key={a.id} className="flex justify-between">
                      <span>{formatDate(a.date)}</span>
                      <span>{a.mode === 'quiz' ? (a.correct ? 'quiz correct' : 'quiz missed') : `card conf. ${a.confidence}`}</span>
                    </li>
                  ))}
                </ul>
                <p className="mt-3 text-[0.7rem] leading-snug text-muted-foreground">Based on your own ratings and quiz answers. Not a measure of mastery.</p>
              </>
            )}
          </section>
          {related.length > 0 && (
            <section className="sheet p-5">
              <h2 className="eyebrow mb-3">Shares a tag</h2>
              <ul className="space-y-2">
                {related.map((r) => (
                  <li key={r.id}>
                    <Link href={`/library/${r.id}`} className="font-read text-sm hover:underline underline-offset-4">
                      {r.title}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </aside>
      </div>
      <ItemEditor item={item} open={editing} onOpenChange={setEditing} />
    </div>
  );
}
