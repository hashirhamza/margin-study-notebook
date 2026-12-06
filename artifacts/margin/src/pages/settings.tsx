import { HardDrive, KeyRound, ShieldAlert, Trash2 } from 'lucide-react';
import { Confirm, PageHeader } from '@/components/bits';
import { ExportButton, ImportButton } from '@/components/portability';
import { useToast } from '@/hooks/use-toast';
import { emptyData, SCHEMA_VERSION } from '@/lib/model';
import { bytesUsed } from '@/lib/storage';
import { useStore } from '@/lib/store';
import { LegacyNotebook } from '@/components/legacy-notebook';

export default function Settings() {
  const { data, status, replaceAll, removeDemo, addDemo } = useStore();
  const { toast } = useToast();
  const kb = bytesUsed(data) / 1024;
  const hasDemo = data.sources.some((s) => s.isDemo);

  return (
    <div className="max-w-3xl">
      <PageHeader eyebrow="Privacy & data" title="Where your notebook lives" />

      <LegacyNotebook />

      <section className="rise sheet ruled margin-line mb-6 space-y-4 p-6 pl-9 font-read leading-relaxed">
        <p className="flex gap-3">
          <HardDrive className="mt-1 h-4 w-4 shrink-0 text-primary" />
          <span>
            Everything you add &mdash; source text, review drafts, approved cards, citations, tags and study history &mdash; is saved in <strong>PostgreSQL, tied to your signed-in account</strong>. Sign in to the same account to use it on another device.
          </span>
        </p>
        <p className="flex gap-3">
          <KeyRound className="mt-1 h-4 w-4 shrink-0 text-[hsl(var(--margin-red))]" />
          <span>
            Sign-in is required for every notebook page and data request. Your account can access only its own notebook. Sign out on shared devices; anyone using your active session can access your notes. This is not end-to-end encryption.
          </span>
        </p>
        <p className="flex gap-3">
          <ShieldAlert className="mt-1 h-4 w-4 shrink-0 text-[hsl(var(--margin-red))]" />
          <span>
            Clearing browser data does not erase a saved account notebook. Wait for <strong>Saved to account</strong> before leaving. Downloads contain your entire guide in plain JSON; keep them somewhere private.
          </span>
        </p>
      </section>

      <section className="rise sheet mb-6 p-6" aria-labelledby="store-h">
        <h2 id="store-h" className="eyebrow mb-3">
          Storage
        </h2>
        <dl className="grid grid-cols-2 gap-y-2 text-sm md:grid-cols-4">
          <dt className="text-muted-foreground">Status</dt>
          <dd data-testid="text-storage-status" className={status.kind === 'ok' ? 'text-[hsl(var(--sage))]' : 'text-destructive'}>
            {status.kind === 'ok' ? 'Saved to account' : status.kind === 'saveFailed' ? 'Save failed' : 'Saving…'}
          </dd>
          <dt className="text-muted-foreground">Size</dt>
          <dd className="font-mono">{kb.toFixed(1)} KB</dd>
          <dt className="text-muted-foreground">Schema</dt>
          <dd className="font-mono">v{SCHEMA_VERSION}</dd>
          <dt className="text-muted-foreground">Contents</dt>
          <dd className="font-mono">
            {data.sources.length} src &middot; {data.items.length} items &middot; {data.attempts.length} attempts
          </dd>
        </dl>
        <p className="mt-3 text-xs text-muted-foreground">Changes save automatically to PostgreSQL. Conflicting edits from another tab or device are rejected instead of silently overwriting data.</p>
      </section>

      <section className="rise sheet mb-6 p-6" aria-labelledby="port-h">
        <h2 id="port-h" className="eyebrow mb-2">
          Backup and move
        </h2>
        <p className="mb-4 text-sm text-muted-foreground">Download one full JSON file containing every source excerpt, pending or discarded review item, approved library card, tag, citation and study attempt. Import validates the file and replaces your account notebook only after confirmation.</p>
        <div className="flex flex-wrap gap-2">
          <ExportButton className="btn btn-primary" />
          <ImportButton />
        </div>
      </section>

      <section className="rise sheet p-6" aria-labelledby="demo-h">
        <h2 id="demo-h" className="eyebrow mb-2">
          Demo material and reset
        </h2>
        <p className="mb-4 text-sm text-muted-foreground">
          The demo sources on learning and memory are labelled Demo. Their approved items are sample pre-reviewed examples, not something Margin approved automatically.
        </p>
        <div className="flex flex-wrap gap-2">
          {hasDemo ? (
            <Confirm
              trigger={<button className="btn btn-outline" data-testid="button-remove-demo">Remove demo material</button>}
              title="Remove demo material?"
              description="Demo sources, their items and any study attempts on them are deleted. Your own sources are untouched."
              confirmLabel="Remove demo"
              onConfirm={() => {
                removeDemo();
                toast({ title: 'Demo material removed' });
              }}
            />
          ) : (
            <button
              className="btn btn-outline"
              data-testid="button-add-demo"
              onClick={() => {
                addDemo();
                toast({ title: 'Demo material restored' });
              }}
            >
              Restore demo material
            </button>
          )}
          <Confirm
            trigger={
              <button className="btn btn-danger" data-testid="button-erase-all">
                <Trash2 className="h-4 w-4" /> Erase everything
              </button>
            }
            title="Erase the whole notebook?"
            description="All sources, review and library items, and study history in your signed-in account are deleted across devices. This cannot be undone in the app. Download a full JSON backup first if unsure."
            confirmLabel="Erase everything"
            onConfirm={() => {
              replaceAll(emptyData());
              toast({ title: 'Notebook erased' });
            }}
          />
        </div>
      </section>
    </div>
  );
}
