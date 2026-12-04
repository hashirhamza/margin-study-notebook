import { HardDrive, KeyRound, ShieldAlert, Trash2 } from 'lucide-react';
import { Confirm, PageHeader } from '@/components/bits';
import { ExportButton, ImportButton } from '@/components/portability';
import { useToast } from '@/hooks/use-toast';
import { emptyData, SCHEMA_VERSION } from '@/lib/model';
import { bytesUsed } from '@/lib/storage';
import { useStore } from '@/lib/store';

export default function Settings() {
  const { data, status, replaceAll, removeDemo, addDemo } = useStore();
  const { toast } = useToast();
  const kb = bytesUsed(data) / 1024;
  const hasDemo = data.sources.some((s) => s.isDemo);

  return (
    <div className="max-w-3xl">
      <PageHeader eyebrow="Privacy & data" title="Where your notebook lives" />

      <section className="rise sheet ruled margin-line mb-6 space-y-4 p-6 pl-9 font-read leading-relaxed">
        <p className="flex gap-3">
          <HardDrive className="mt-1 h-4 w-4 shrink-0 text-primary" />
          <span>
            Everything you add &mdash; source text, items, study history &mdash; is saved in this browser&rsquo;s <strong>local storage</strong> on this device. Margin has no server, no account and no AI service. Your text is never uploaded.
          </span>
        </p>
        <p className="flex gap-3">
          <KeyRound className="mt-1 h-4 w-4 shrink-0 text-[hsl(var(--margin-red))]" />
          <span>
            Local is not the same as protected. The data is <strong>not encrypted and not password protected</strong>. Anyone who uses this browser profile, or software with access to it, can read it.
          </span>
        </p>
        <p className="flex gap-3">
          <ShieldAlert className="mt-1 h-4 w-4 shrink-0 text-[hsl(var(--margin-red))]" />
          <span>
            Clearing browsing data, using a private window, or switching browsers or devices means the notebook is <strong>gone or not there</strong>. Export a JSON backup regularly.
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
            {status.kind === 'ok' ? 'Saving normally' : status.kind === 'saveFailed' ? 'Save failed' : status.kind === 'corrupt' ? 'Paused (unreadable data)' : 'Unavailable'}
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
        <p className="mt-3 text-xs text-muted-foreground">Browsers usually allow around 5 MB per site for local storage.</p>
      </section>

      <section className="rise sheet mb-6 p-6" aria-labelledby="port-h">
        <h2 id="port-h" className="eyebrow mb-2">
          Backup and move
        </h2>
        <p className="mb-4 text-sm text-muted-foreground">Export writes one JSON file with everything, including full source text. Import validates the file and replaces the current notebook after you confirm.</p>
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
            description="All sources, items and study history in this browser are deleted. This cannot be undone. Export first if unsure."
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
