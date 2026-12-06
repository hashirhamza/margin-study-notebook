import { type ReactNode, useState } from 'react';
import { Link } from 'wouter';
import { ArrowUpRight, Quote } from 'lucide-react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { type Citation, type ItemType, type Source, TYPE_LABEL } from '@/lib/model';
import { cn } from '@/lib/utils';

const TYPE_TONE: Record<ItemType, string> = {
  concept: 'bg-[hsl(208_52%_26%/.09)] text-[hsl(208_52%_26%)]',
  terminology: 'bg-[hsl(170_30%_38%/.12)] text-[hsl(170_35%_26%)]',
  system: 'bg-[hsl(28_50%_50%/.13)] text-[hsl(24_50%_32%)]',
  process: 'bg-[hsl(262_20%_50%/.12)] text-[hsl(262_25%_36%)]',
  'how-to': 'bg-[hsl(46_88%_60%/.25)] text-[hsl(36_60%_26%)]',
  question: 'bg-[hsl(356_62%_58%/.12)] text-[hsl(356_50%_38%)]',
};

export function TypeBadge({ type }: { type: ItemType }) {
  return (
    <span data-testid={`badge-type-${type}`} className={cn('inline-flex items-center rounded-full px-2 py-0.5 font-mono text-[0.68rem] uppercase tracking-wider', TYPE_TONE[type])}>
      {TYPE_LABEL[type]}
    </span>
  );
}

export function Provenance({ kind }: { kind: 'source' | 'edited' | 'prompt' | 'demo' | 'merged' }) {
  const map = {
    source: ['Exact source text', 'text-[hsl(var(--sage))] border-[hsl(var(--sage)/.35)]'],
    edited: ['User-edited', 'text-[hsl(24_60%_36%)] border-[hsl(24_60%_36%/.35)]'],
    prompt: ['Study prompt · interpretation, not source fact', 'text-[hsl(356_45%_42%)] border-[hsl(356_45%_42%/.3)] border-dashed'],
    demo: ['Sample · pre-reviewed demo', 'text-muted-foreground border-border'],
    merged: ['Merged', 'text-primary border-primary/30'],
  } as const;
  const [label, tone] = map[kind];
  return <span className={cn('inline-flex items-center rounded border px-1.5 py-px font-mono text-[0.65rem] uppercase tracking-wider', tone)}>{label}</span>;
}

export function PageHeader({ eyebrow, title, lede, actions }: { eyebrow: string; title: ReactNode; lede?: ReactNode; actions?: ReactNode }) {
  return (
    <header className="rise mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
      <div className="max-w-2xl">
        <p className="eyebrow mb-2">{eyebrow}</p>
        <h1 className="font-display text-3xl font-medium leading-tight tracking-tight md:text-[2.6rem]">{title}</h1>
        {lede && <p className="mt-3 text-[0.95rem] leading-relaxed text-muted-foreground">{lede}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </header>
  );
}

export function Empty({ title, body, action }: { title: string; body: ReactNode; action?: ReactNode }) {
  return (
    <div data-testid="empty-state" className="rise ruled sheet margin-line flex flex-col items-start gap-3 px-8 py-10 pl-10">
      <p className="font-display text-xl italic">{title}</p>
      <p className="max-w-md text-sm leading-relaxed text-muted-foreground">{body}</p>
      {action && <div className="mt-1 flex flex-wrap gap-2">{action}</div>}
    </div>
  );
}

export function Meter({ value, tone, label }: { value: number; tone?: string; label: string }) {
  const v = Math.max(0, Math.min(1, value));
  return (
    <div className="meter" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(v * 100)}>
      <span style={{ transform: `scaleX(${v})`, background: tone }} />
    </div>
  );
}

export function CitationCard({ citation, sources, itemId, compact }: { citation: Citation; sources: Source[]; itemId?: string; compact?: boolean }) {
  const src = sources.find((s) => s.id === citation.sourceId);
  const [open, setOpen] = useState(!compact);
  const long = citation.excerpt.length > 260;
  return (
    <figure className="group rounded-md bg-[hsl(var(--background))] p-3">
      {src?.title.startsWith('Generated starter example · ') && (
        <p className="mb-2 text-xs font-medium text-[hsl(var(--margin-red))]">Generated starter example · not supplied course material or a verified reference</p>
      )}
      <blockquote className={cn('quote whitespace-pre-line text-[0.92rem] leading-relaxed text-foreground/90', !open && long && 'line-clamp-3')}>
        <Quote className="mb-1 h-3 w-3 text-[hsl(var(--margin-red))]" aria-hidden />
        {citation.excerpt}
      </blockquote>
      <figcaption className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 pl-4 text-xs text-muted-foreground">
        {src ? (
          <Link
            href={`/sources/${src.id}${itemId ? `?item=${itemId}` : ''}`}
            data-testid={`link-citation-source-${src.id}`}
            className="focus-ring inline-flex items-center gap-1 font-medium text-primary underline-offset-4 hover:underline"
          >
            {src.title}
            <ArrowUpRight className="h-3 w-3 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
          </Link>
        ) : (
          <span className="italic">Source removed</span>
        )}
        {citation.locator && <span className="font-mono text-[0.68rem]">{citation.locator}</span>}
        {compact && long && (
          <button className="focus-ring underline-offset-4 hover:underline" onClick={() => setOpen(!open)}>
            {open ? 'Show less' : 'Show full excerpt'}
          </button>
        )}
      </figcaption>
    </figure>
  );
}

export function Confirm({
  trigger,
  title,
  description,
  confirmLabel,
  onConfirm,
  danger = true,
}: {
  trigger: ReactNode;
  title: string;
  description: ReactNode;
  confirmLabel: string;
  onConfirm: () => void;
  danger?: boolean;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <span onClick={() => setOpen(true)} className="contents">
        {trigger}
      </span>
      <AlertDialog open={open} onOpenChange={setOpen}>
        <AlertDialogContent className="bg-card">
          <AlertDialogHeader>
            <AlertDialogTitle className="font-display text-xl font-medium">{title}</AlertDialogTitle>
            <AlertDialogDescription className="leading-relaxed">{description}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="btn btn-outline">Cancel</AlertDialogCancel>
            <AlertDialogAction data-testid="button-confirm" className={cn('btn', danger ? 'btn-danger' : 'btn-primary')} onClick={onConfirm}>
              {confirmLabel}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

export function Tags({ tags }: { tags: string[] }) {
  if (!tags.length) return null;
  return (
    <div className="flex flex-wrap gap-1.5">
      {tags.map((t) => (
        <span key={t} className="rounded-sm bg-secondary/70 px-1.5 py-0.5 font-mono text-[0.68rem] text-secondary-foreground">
          #{t}
        </span>
      ))}
    </div>
  );
}
