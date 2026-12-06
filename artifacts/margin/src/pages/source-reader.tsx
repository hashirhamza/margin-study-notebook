import { Fragment, type ReactNode, useEffect, useMemo, useRef } from 'react';
import { Link, useLocation, useParams, useSearch } from 'wouter';
import { ArrowLeft, Trash2 } from 'lucide-react';
import { Confirm, Empty, TypeBadge } from '@/components/bits';
import { useToast } from '@/hooks/use-toast';
import { type Block, splitBlocks } from '@/lib/extract';
import { formatDate, type Item } from '@/lib/model';
import { useStore } from '@/lib/store';
import { cn } from '@/lib/utils';

function highlight(text: string, needles: string[]): ReactNode {
  const hit = needles.map((n) => ({ n, i: text.indexOf(n) })).find((x) => x.n && x.i >= 0);
  if (!hit) return text;
  return (
    <>
      {text.slice(0, hit.i)}
      <mark className="hl text-inherit" data-hl>
        {hit.n}
      </mark>
      {text.slice(hit.i + hit.n.length)}
    </>
  );
}

export default function SourceReader() {
  const { id } = useParams<{ id: string }>();
  const search = useSearch();
  const focusItem = new URLSearchParams(search).get('item');
  const { data, deleteSource } = useStore();
  const { toast } = useToast();
  const [, nav] = useLocation();
  const source = data.sources.find((s) => s.id === id);
  const blocks = useMemo(() => (source ? splitBlocks(source.text) : []), [source]);
  const items = data.items.filter((i) => i.status !== 'discarded' && i.citations.some((c) => c.sourceId === id));
  const focused = data.items.find((i) => i.id === focusItem);
  const needles = focused ? focused.citations.filter((c) => c.sourceId === id).map((c) => c.excerpt) : [];
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current?.querySelector('[data-hl]');
    if (el) el.scrollIntoView({ block: 'center', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }, [focusItem, id]);

  if (!source) {
    return <Empty title="Source not found" body="It may have been deleted. Items that cited only this source were removed with it." action={<Link href="/sources" className="btn btn-primary">All sources</Link>} />;
  }

  const notesFor = (b: Block): Item[] => items.filter((i) => i.citations.some((c) => c.sourceId === id && (c.excerpt === b.text || b.text.includes(c.excerpt))));

  return (
    <div ref={root}>
      <Link href="/sources" className="focus-ring mb-6 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" /> Sources
      </Link>
      <header className="rise mb-8">
        <p className="eyebrow mb-2">
          {source.course}
          {source.isDemo && ' · Demo example'}
        </p>
        <h1 className="font-display text-3xl font-medium leading-tight md:text-[2.5rem]">{source.title}</h1>
        <div className="mt-4 flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
          <span className="font-mono text-xs">Added {formatDate(source.createdAt)}</span>
          <span className="font-mono text-xs">{items.length} items cite this source</span>
          {focused && (
            <span className="rounded bg-[hsl(var(--highlight)/.5)] px-2 py-0.5 text-xs text-foreground">
              Highlighting excerpts for &ldquo;{focused.title}&rdquo;
            </span>
          )}
          <span className="flex-1" />
          <Link href={`/review?source=${source.id}`} className="btn btn-outline btn-sm">
            Review its items
          </Link>
          <Confirm
            trigger={
              <button className="btn btn-danger btn-sm" data-testid="button-delete-source">
                <Trash2 className="h-3.5 w-3.5" /> Delete
              </button>
            }
            title="Delete this source?"
            description="The text is removed from your account on all devices. Its citations are removed from items; items left with no citations are deleted along with their study history. Download a full JSON backup first if needed."
            confirmLabel="Delete source"
            onConfirm={() => {
              deleteSource(source.id);
              toast({ title: 'Source deleted' });
              nav('/sources');
            }}
          />
        </div>
      </header>

      <article className="rise sheet ruled margin-line px-6 py-8 pl-8 md:px-12 md:pl-14" aria-label="Source text">
        <div className="grid gap-x-10 lg:grid-cols-[minmax(0,62ch)_1fr]">
          {blocks.map((b, i) => {
            const notes = b.kind === 'heading' ? [] : notesFor(b);
            const isFocus = needles.some((n) => b.text.includes(n));
            return (
              <Fragment key={i}>
                <div className={cn('font-read text-[1.06rem] leading-8 text-foreground/90', b.kind === 'heading' ? 'mt-6 first:mt-0' : 'mb-8')}>
                  {b.kind === 'heading' ? (
                    <h2 className="font-display text-xl font-medium text-primary">{b.heading}</h2>
                  ) : (
                    <p className="whitespace-pre-line">{isFocus ? highlight(b.text, needles) : b.text}</p>
                  )}
                </div>
                <aside className={cn('mb-6 space-y-1.5 border-l border-dashed border-[hsl(var(--margin-red)/.4)] pl-3 lg:mb-0', notes.length === 0 && 'hidden lg:block lg:border-transparent')} aria-label="Items from this passage">
                  {notes.map((n) => (
                    <Link key={n.id} href={n.status === 'approved' ? `/library/${n.id}` : `/review?source=${source.id}#${n.id}`} className="focus-ring group block text-xs leading-snug">
                      <span className="flex items-center gap-1.5">
                        <TypeBadge type={n.type} />
                        <span className={cn('font-mono text-[0.62rem] uppercase', n.status === 'pending' ? 'text-[hsl(var(--margin-red))]' : 'text-muted-foreground')}>{n.status}</span>
                      </span>
                      <span className="mt-0.5 block font-display italic text-foreground/80 group-hover:underline">{n.title}</span>
                    </Link>
                  ))}
                </aside>
              </Fragment>
            );
          })}
        </div>
      </article>
    </div>
  );
}
