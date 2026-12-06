import { useMemo, useState } from 'react';
import { Link, useSearch } from 'wouter';
import { Search } from 'lucide-react';
import { CitationCard, Empty, PageHeader, Provenance, Tags, TypeBadge } from '@/components/bits';
import { parseSteps } from '@/lib/extract';
import { type Item, ITEM_TYPES, type MarginData, splitSentences, TYPE_LABEL } from '@/lib/model';
import { useStore } from '@/lib/store';
import { cn } from '@/lib/utils';

type Tab = 'items' | 'summaries' | 'howto';

const courseOf = (i: Item, d: MarginData) => d.sources.find((s) => s.id === i.citations[0]?.sourceId)?.course ?? '';

export default function Library() {
  const { data } = useStore();
  const params = new URLSearchParams(useSearch());
  const [tab, setTab] = useState<Tab>(params.get('view') === 'howto' ? 'howto' : 'items');
  const [q, setQ] = useState('');
  const [type, setType] = useState('');
  const [tag, setTag] = useState('');
  const [course, setCourse] = useState(params.get('course') ?? '');

  const approved = data.items.filter((i) => i.status === 'approved');
  const allTags = Array.from(new Set(approved.flatMap((i) => i.tags))).sort();
  const courses = Array.from(new Set(data.sources.map((s) => s.course)));

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return approved.filter((i) => {
      if (type && i.type !== type) return false;
      if (tag && !i.tags.includes(tag)) return false;
      if (course && courseOf(i, data) !== course) return false;
      if (!needle) return true;
      const srcTitles = i.citations.map((c) => data.sources.find((s) => s.id === c.sourceId)?.title ?? '').join(' ');
      return [i.title, i.body, i.tags.join(' '), srcTitles, i.citations.map((c) => c.excerpt).join(' ')].join(' ').toLowerCase().includes(needle);
    });
  }, [approved, q, type, tag, course, data]);

  const tabs: [Tab, string][] = [
    ['items', `Items (${filtered.length})`],
    ['summaries', 'Source summaries'],
    ['howto', 'How-to guides'],
  ];

  return (
    <div>
      <PageHeader eyebrow="Library" title="What you have approved" lede="Only reviewed items live here. Every fact is a quoted passage that links back to where it came from." />

      {approved.length === 0 ? (
        <Empty
          title="Your library is empty"
          body="Items arrive here once you approve them in Review."
          action={
            <Link href="/review" className="btn btn-primary">
              Open review
            </Link>
          }
        />
      ) : (
        <>
          <div className="sheet mb-6 grid gap-3 p-4 md:grid-cols-[1fr_auto_auto_auto]">
            <label className="relative">
              <span className="sr-only">Search library</span>
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input data-testid="input-search" type="search" className="field" style={{ paddingLeft: '2.5rem' }} placeholder="Search titles, text, tags, sources" value={q} onChange={(e) => setQ(e.target.value)} />
            </label>
            <select aria-label="Filter by type" data-testid="select-type" className="field md:w-auto" value={type} onChange={(e) => setType(e.target.value)}>
              <option value="">All types</option>
              {ITEM_TYPES.map((t) => (
                <option key={t} value={t}>
                  {TYPE_LABEL[t]}
                </option>
              ))}
            </select>
            <select aria-label="Filter by tag" data-testid="select-tag" className="field md:w-auto" value={tag} onChange={(e) => setTag(e.target.value)}>
              <option value="">All tags</option>
              {allTags.map((t) => (
                <option key={t} value={t}>
                  #{t}
                </option>
              ))}
            </select>
            <select aria-label="Filter by course" data-testid="select-course" className="field md:w-auto" value={course} onChange={(e) => setCourse(e.target.value)}>
              <option value="">All courses</option>
              {courses.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div role="tablist" aria-label="Library views" className="mb-6 flex gap-1 border-b">
            {tabs.map(([k, label]) => (
              <button
                key={k}
                role="tab"
                aria-selected={tab === k}
                data-testid={`tab-${k}`}
                onClick={() => setTab(k)}
                className={cn('focus-ring relative -mb-px px-3 py-2 text-sm transition-colors', tab === k ? 'font-medium text-foreground' : 'text-muted-foreground hover:text-foreground')}
              >
                {label}
                <span className={cn('absolute inset-x-2 -bottom-px h-[2px] origin-left bg-[hsl(var(--margin-red))] transition-transform duration-300', tab === k ? 'scale-x-100' : 'scale-x-0')} />
              </button>
            ))}
          </div>

          {tab === 'items' && <ItemList items={filtered} data={data} />}
          {tab === 'summaries' && <Summaries items={filtered} data={data} />}
          {tab === 'howto' && <HowTos items={filtered} data={data} />}
        </>
      )}
    </div>
  );
}

function ItemList({ items, data }: { items: Item[]; data: MarginData }) {
  if (!items.length) return <Empty title="No matches" body="Try a different search term or clear the filters." />;
  return (
    <ul className="grid gap-3 md:grid-cols-2">
      {items.map((i, idx) => (
        <li key={i.id} className="rise" style={{ animationDelay: `${Math.min(idx, 12) * 25}ms` }}>
          <Link href={`/library/${i.id}`} className="sheet lift focus-ring group flex h-full flex-col gap-2 p-5" data-testid={`card-item-${i.id}`}>
            <div className="flex flex-wrap items-center gap-2">
              <TypeBadge type={i.type} />
              {i.userEdited && <Provenance kind="edited" />}
              {i.isDemo && <Provenance kind="demo" />}
            </div>
            <h3 className="font-display text-lg leading-snug group-hover:underline underline-offset-4">{i.title}</h3>
            <p className="font-read line-clamp-3 text-sm leading-relaxed text-muted-foreground">{i.body}</p>
            <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-1">
              <Tags tags={i.tags} />
              <span className="font-mono text-[0.68rem] text-muted-foreground">
                {i.citations.length} {i.citations.length === 1 ? 'citation' : 'citations'} &middot; {courseOf(i, data)}
              </span>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}

function Summaries({ items, data }: { items: Item[]; data: MarginData }) {
  const groups = data.sources
    .map((s) => {
      const entries = items
        .flatMap((i) => i.citations.filter((c) => c.sourceId === s.id).map((c) => ({ item: i, c, pos: s.text.indexOf(c.excerpt) })))
        .sort((a, b) => a.pos - b.pos);
      return { s, entries };
    })
    .filter((g) => g.entries.length);
  if (!groups.length) return <Empty title="Nothing to summarise" body="Summaries are built only from approved items that match your filters." />;
  return (
    <div className="space-y-6">
      <p className="text-sm text-muted-foreground">
        Extractive summaries: the first sentence of each approved passage, quoted exactly and in source order. Nothing is paraphrased. Discarded and pending items are excluded.
      </p>
      {groups.map(({ s, entries }) => (
        <section key={s.id} className="sheet ruled margin-line p-6 pl-8" aria-labelledby={`sum-${s.id}`}>
          <p className="eyebrow">{s.course}</p>
          <h3 id={`sum-${s.id}`} className="font-display mb-4 text-xl">
            <Link href={`/sources/${s.id}`} className="focus-ring hover:underline underline-offset-4">
              {s.title}
            </Link>
          </h3>
          <ol className="space-y-3">
            {entries.map(({ item, c }, k) => (
              <li key={item.id + k} className="font-read leading-relaxed">
                &ldquo;{splitSentences(c.excerpt)[0] ?? c.excerpt}&rdquo;{' '}
                <Link href={`/sources/${s.id}?item=${item.id}`} className="focus-ring whitespace-nowrap font-mono text-[0.68rem] text-primary underline-offset-4 hover:underline">
                  [{c.locator || 'source'}]
                </Link>
              </li>
            ))}
          </ol>
        </section>
      ))}
    </div>
  );
}

function HowTos({ items, data }: { items: Item[]; data: MarginData }) {
  const guides = items.filter((i) => i.type === 'how-to');
  if (!guides.length)
    return <Empty title="No how-to guides" body="Guides appear only for approved how-to items, which come from numbered instructions in your sources. Margin never invents steps." />;
  return (
    <div className="space-y-5">
      {guides.map((g) => {
        const instructional = g.citations.filter((c) => /^\s*\d+[.)]\s+/m.test(c.excerpt));
        return (
          <section key={g.id} className="sheet p-6">
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <TypeBadge type="how-to" />
              <Provenance kind="source" />
            </div>
            <h3 className="font-display mb-4 text-xl">
              <Link href={`/library/${g.id}`} className="hover:underline underline-offset-4">
                {g.title}
              </Link>
            </h3>
            {instructional.length ? (
              instructional.map((c, k) => (
                <div key={k} className="mb-4">
                  <ol className="space-y-2">
                    {parseSteps(c.excerpt).map((step, n) => (
                      <li key={n} className="flex gap-3">
                        <span className="font-mono mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-[hsl(var(--margin-red)/.5)] text-xs text-[hsl(var(--margin-red))]">{n + 1}</span>
                        <span className="font-read leading-relaxed">{step}</span>
                      </li>
                    ))}
                  </ol>
                  <p className="mt-3 text-xs text-muted-foreground">
                    Steps in original source order from{' '}
                    <Link className="text-primary underline-offset-4 hover:underline" href={`/sources/${c.sourceId}?item=${g.id}`}>
                      {data.sources.find((s) => s.id === c.sourceId)?.title ?? 'source'}
                    </Link>
                  </p>
                </div>
              ))
            ) : (
              <>
                <p className="mb-3 text-sm text-muted-foreground">This item is labelled how-to but its source passage has no numbered steps, so it is shown as quoted.</p>
                {g.citations.map((c, k) => (
                  <CitationCard key={k} citation={c} sources={data.sources} itemId={g.id} />
                ))}
              </>
            )}
          </section>
        );
      })}
    </div>
  );
}
