import { useMemo, useState } from 'react';
import { Link, useLocation, useSearch } from 'wouter';
import { Check, Combine, Pencil, RotateCcw, Trash2 } from 'lucide-react';
import { CitationCard, Confirm, Empty, PageHeader, Provenance, Tags, TypeBadge } from '@/components/bits';
import { ItemEditor } from '@/components/item-editor';
import { useToast } from '@/hooks/use-toast';
import { type Item } from '@/lib/model';
import { useStore } from '@/lib/store';
import { cn } from '@/lib/utils';

export default function Review() {
  const { data, setStatus, mergeItems } = useStore();
  const { toast } = useToast();
  const search = useSearch();
  const [, nav] = useLocation();
  const sourceFilter = new URLSearchParams(search).get('source') ?? '';
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [editing, setEditing] = useState<Item | null>(null);
  const [showDiscarded, setShowDiscarded] = useState(false);

  const inScope = (i: Item) => !sourceFilter || i.citations.some((c) => c.sourceId === sourceFilter);
  const pending = useMemo(() => data.items.filter((i) => i.status === 'pending' && inScope(i)), [data.items, sourceFilter]); // eslint-disable-line react-hooks/exhaustive-deps
  const discarded = data.items.filter((i) => i.status === 'discarded' && inScope(i));
  const sel = pending.filter((i) => selected.has(i.id));
  const sourcesWithPending = data.sources.filter((s) => data.items.some((i) => i.status === 'pending' && i.citations.some((c) => c.sourceId === s.id)));

  const toggle = (id: string) =>
    setSelected((s) => {
      const n = new Set(s);
      n.has(id) ? n.delete(id) : n.add(id);
      return n;
    });
  const clear = () => setSelected(new Set());

  const act = (ids: string[], status: 'approved' | 'discarded') => {
    setStatus(ids, status);
    setSelected((s) => {
      const n = new Set(s);
      ids.forEach((i) => n.delete(i));
      return n;
    });
    toast({ title: status === 'approved' ? `${ids.length} approved` : `${ids.length} discarded`, description: status === 'approved' ? 'Now in your library and available to study.' : 'Kept below in Discarded; excluded from library and study.' });
  };

  const merge = () => {
    const id = mergeItems(sel.map((i) => i.id));
    if (id) {
      clear();
      toast({ title: 'Merged', description: `${sel.length} items combined. All ${sel.reduce((n, i) => n + i.citations.length, 0)} citations are kept.` });
    }
  };

  return (
    <div>
      <PageHeader
        eyebrow="Review"
        title="Approve what is worth knowing"
        lede="Source-based extraction split your material into passages. Check each one, fix titles or types, merge duplicates, and discard noise. Only approved items reach the library and study sessions."
      />

      <div className="mb-6 flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2 text-sm">
          <span className="eyebrow">Source</span>
          <select
            data-testid="select-review-source"
            className="field w-auto py-1.5"
            value={sourceFilter}
            onChange={(e) => {
              clear();
              nav(e.target.value ? `/review?source=${e.target.value}` : '/review');
            }}
          >
            <option value="">All sources</option>
            {data.sources.map((s) => (
              <option key={s.id} value={s.id}>
                {s.title}
                {sourcesWithPending.includes(s) ? '' : ' (nothing pending)'}
              </option>
            ))}
          </select>
        </label>
        {pending.length > 0 && (
          <label className="flex cursor-pointer items-center gap-2 text-sm">
            <input
              type="checkbox"
              data-testid="checkbox-select-all"
              className="h-4 w-4 accent-[hsl(var(--primary))]"
              checked={sel.length === pending.length}
              onChange={(e) => setSelected(e.target.checked ? new Set(pending.map((i) => i.id)) : new Set())}
            />
            Select all {pending.length}
          </label>
        )}
      </div>

      {sel.length > 0 && (
        <div role="toolbar" aria-label="Bulk actions" className="pop sticky top-[118px] z-20 mb-5 flex flex-wrap items-center gap-2 rounded-lg border border-primary/25 bg-card/95 p-3 shadow-md backdrop-blur md:top-4">
          <span className="mr-2 font-mono text-xs">{sel.length} selected</span>
          <button className="btn btn-primary btn-sm" onClick={() => act(sel.map((i) => i.id), 'approved')} data-testid="button-bulk-approve">
            <Check className="h-3.5 w-3.5" /> Approve
          </button>
          <button className="btn btn-outline btn-sm" disabled={sel.length < 2} onClick={merge} data-testid="button-bulk-merge" title={sel.length < 2 ? 'Select at least two items to merge' : undefined}>
            <Combine className="h-3.5 w-3.5" /> Merge {sel.length >= 2 ? sel.length : ''}
          </button>
          <button className="btn btn-danger btn-sm" onClick={() => act(sel.map((i) => i.id), 'discarded')} data-testid="button-bulk-discard">
            <Trash2 className="h-3.5 w-3.5" /> Discard
          </button>
          <button className="btn btn-ghost btn-sm ml-auto" onClick={clear}>
            Clear
          </button>
        </div>
      )}

      {pending.length === 0 ? (
        <Empty
          title={sourceFilter ? 'This source is fully reviewed' : 'The review queue is empty'}
          body="Add a new source to extract more passages, or go study what you have already approved."
          action={
            <>
              <Link href="/sources?new=1" className="btn btn-primary">
                Add source
              </Link>
              <Link href="/study" className="btn btn-outline">
                Study approved items
              </Link>
            </>
          }
        />
      ) : (
        <ul className="space-y-4">
          {pending.map((item, idx) => {
            const isSel = selected.has(item.id);
            return (
              <li
                key={item.id}
                id={item.id}
                data-testid={`card-review-${item.id}`}
                className={cn('rise sheet scroll-mt-24 p-5 transition-[box-shadow,border-color]', isSel && 'border-primary/50 shadow-md')}
                style={{ animationDelay: `${Math.min(idx, 10) * 30}ms` }}
              >
                <div className="flex gap-4">
                  <input
                    type="checkbox"
                    aria-label={`Select ${item.title}`}
                    data-testid={`checkbox-item-${item.id}`}
                    className="mt-1.5 h-4 w-4 shrink-0 accent-[hsl(var(--primary))]"
                    checked={isSel}
                    onChange={() => toggle(item.id)}
                  />
                  <div className="min-w-0 flex-1 space-y-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <TypeBadge type={item.type} />
                      {item.isDemo && <Provenance kind="demo" />}
                      {item.mergedFrom && <Provenance kind="merged" />}
                      {item.userEdited ? <Provenance kind="edited" /> : <Provenance kind="source" />}
                    </div>
                    <h3 className="font-display text-xl leading-snug">{item.title}</h3>
                    {item.userEdited && <p className="font-read whitespace-pre-line leading-relaxed">{item.body}</p>}
                    <Tags tags={item.tags} />
                    <div className="space-y-2">
                      {item.citations.map((c, i) => (
                        <CitationCard key={i} citation={c} sources={data.sources} itemId={item.id} compact />
                      ))}
                    </div>
                    <div className="flex flex-wrap gap-2 pt-1">
                      <button className="btn btn-primary btn-sm" onClick={() => act([item.id], 'approved')} data-testid={`button-approve-${item.id}`}>
                        <Check className="h-3.5 w-3.5" /> Approve
                      </button>
                      <button className="btn btn-outline btn-sm" onClick={() => setEditing(item)} data-testid={`button-edit-${item.id}`}>
                        <Pencil className="h-3.5 w-3.5" /> Edit
                      </button>
                      <button className="btn btn-ghost btn-sm text-destructive" onClick={() => act([item.id], 'discarded')} data-testid={`button-discard-${item.id}`}>
                        <Trash2 className="h-3.5 w-3.5" /> Discard
                      </button>
                    </div>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {discarded.length > 0 && (
        <section className="mt-12">
          <button className="btn btn-ghost" aria-expanded={showDiscarded} onClick={() => setShowDiscarded(!showDiscarded)} data-testid="button-toggle-discarded">
            {showDiscarded ? 'Hide' : 'Show'} discarded ({discarded.length})
          </button>
          {showDiscarded && (
            <ul className="pop mt-3 divide-y rounded-lg border bg-card/60">
              {discarded.map((i) => (
                <li key={i.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                  <TypeBadge type={i.type} />
                  <span className="flex-1 text-sm text-muted-foreground line-through decoration-[hsl(var(--margin-red)/.5)]">{i.title}</span>
                  <button className="btn btn-outline btn-sm" onClick={() => setStatus([i.id], 'pending')} data-testid={`button-restore-${i.id}`}>
                    <RotateCcw className="h-3.5 w-3.5" /> Restore to review
                  </button>
                </li>
              ))}
            </ul>
          )}
          {showDiscarded && (
            <div className="mt-3">
              <Confirm
                trigger={<button className="btn btn-ghost btn-sm text-muted-foreground">What does discard do?</button>}
                title="About discarded items"
                description="Discarded items stay saved so you can restore them, but they never appear in the library, summaries, study sessions or progress."
                confirmLabel="Understood"
                danger={false}
                onConfirm={() => undefined}
              />
            </div>
          )}
        </section>
      )}

      <ItemEditor item={editing} open={!!editing} onOpenChange={(o) => !o && setEditing(null)} />
    </div>
  );
}
