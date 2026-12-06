import { type ReactNode } from 'react';
import { Link, useLocation } from 'wouter';
import { BookOpen, FileText, GraduationCap, Inbox, LayoutGrid, LineChart, Settings } from 'lucide-react';
import { useStore } from '@/lib/store';
import { cn } from '@/lib/utils';
import { useClerk, useUser } from '@clerk/react';
import { ExportButton } from './portability';
import { STORAGE_KEY } from '@/lib/storage';

const NAV = [
  { href: '/', label: 'Notebook', icon: LayoutGrid },
  { href: '/sources', label: 'Sources', icon: FileText },
  { href: '/review', label: 'Review', icon: Inbox },
  { href: '/library', label: 'Library', icon: BookOpen },
  { href: '/study', label: 'Study', icon: GraduationCap },
  { href: '/understanding', label: 'Understanding', icon: LineChart },
  { href: '/settings', label: 'Privacy & data', icon: Settings },
];

function StorageBanner() {
  const { status } = useStore();
  if (status.kind === 'ok') return null;
  return (
    <div role="status" data-testid="status-storage" className="border-b bg-secondary/40 px-5 py-3 text-sm">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-3">
        <p className="flex-1 leading-snug">{status.kind === 'saving' ? 'Saving changes to your private account… Keep this page open until saved.' : status.message}</p>
      </div>
    </div>
  );
}

export function Shell({ children }: { children: ReactNode }) {
  const [loc] = useLocation();
  const { data, status } = useStore();
  const { signOut } = useClerk();
  const { user } = useUser();
  let hasLegacy = false;
  try { hasLegacy = !!window.localStorage.getItem(STORAGE_KEY); } catch { /* optional legacy recovery */ }
  const pending = data.items.filter((i) => i.status === 'pending').length;
  const active = (href: string) => (href === '/' ? loc === '/' : loc === href || loc.startsWith(href + '/'));

  return (
    <div className="flex min-h-[100dvh] flex-col md:flex-row">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-50 btn btn-primary">
        Skip to content
      </a>
      <aside className="sticky top-0 z-30 border-b border-sidebar-border bg-sidebar/95 backdrop-blur md:h-[100dvh] md:w-60 md:shrink-0 md:border-b-0 md:border-r">
        <div className="flex items-center justify-between px-5 py-4 md:block md:px-6 md:py-8">
          <Link href="/" className="focus-ring group flex items-baseline gap-2" data-testid="link-home">
            <span className="font-display text-[1.7rem] font-medium italic leading-none tracking-tight text-primary">Margin</span>
            <span className="h-5 w-px translate-y-1 bg-[hsl(var(--margin-red))] transition-transform group-hover:scale-y-125" aria-hidden />
          </Link>
          <p className="hidden pt-2 text-xs leading-snug text-muted-foreground md:block">A private notebook. Saved to your account.</p>
        </div>
        <nav aria-label="Main" className="flex gap-1 overflow-x-auto px-3 pb-3 md:flex-col md:px-3 md:pb-0">
          {NAV.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              data-testid={`link-nav-${label.toLowerCase().split(' ')[0]}`}
              aria-current={active(href) ? 'page' : undefined}
              className={cn(
                'focus-ring group relative flex shrink-0 items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors',
                active(href) ? 'bg-sidebar-accent font-medium text-foreground' : 'text-sidebar-foreground/75 hover:bg-sidebar-accent/60 hover:text-foreground',
              )}
            >
              {active(href) && <span className="absolute inset-y-1.5 left-0 hidden w-[2px] rounded bg-[hsl(var(--margin-red))] md:block" aria-hidden />}
              <Icon className="h-4 w-4 opacity-70 transition-transform group-hover:-rotate-3" />
              <span>{label}</span>
              {href === '/review' && pending > 0 && (
                <span data-testid="badge-pending-count" className="ml-auto rounded-full bg-[hsl(var(--margin-red))] px-1.5 font-mono text-[0.65rem] text-white">
                  {pending}
                </span>
              )}
            </Link>
          ))}
        </nav>
        <div className="flex flex-wrap items-center gap-2 px-5 pb-4 md:mt-8">
          <p className="w-full truncate text-xs text-muted-foreground" data-testid="account-email">{user?.primaryEmailAddress?.emailAddress}</p>
          <button className="btn btn-outline btn-sm" disabled={status.kind !== 'ok'}
            onClick={() => void signOut({ redirectUrl: import.meta.env.BASE_URL })} data-testid="button-sign-out">
            Sign out
          </button>
          <span className="text-xs text-muted-foreground" data-testid="account-save-status">{status.kind === 'ok' ? 'Saved to account' : 'Saving…'}</span>
        </div>
      </aside>
      <div className="min-w-0 flex-1">
        <StorageBanner />
        <header className="flex flex-wrap items-center justify-end gap-3 border-b px-5 py-3">
          {hasLegacy && <Link href="/settings" className="text-sm text-primary underline">Recover old browser notes</Link>}
          <ExportButton className="btn btn-outline btn-sm" />
        </header>
        <main id="main" className="mx-auto w-full max-w-5xl px-5 pb-24 pt-8 md:px-10 md:pt-12">
          {children}
        </main>
      </div>
    </div>
  );
}
