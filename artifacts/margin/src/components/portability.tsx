import { useRef, useState } from 'react';
import { Download, Upload } from 'lucide-react';
import { Confirm } from './bits';
import { useToast } from '@/hooks/use-toast';
import { type MarginData } from '@/lib/model';
import { downloadText, validateData } from '@/lib/storage';
import { useStore } from '@/lib/store';
import { exportNotebook } from '@workspace/api-client-react';

export function ExportButton({ className = 'btn btn-outline' }: { className?: string }) {
  const { status } = useStore();
  const { toast } = useToast();
  const [busy, setBusy] = useState(false);
  return (
    <button
      data-testid="button-export"
      className={className}
      disabled={busy || status.kind !== 'ok'}
      onClick={async () => {
        setBusy(true);
        try {
          const data = await exportNotebook({ credentials: 'same-origin', cache: 'no-store' });
          downloadText(`margin-study-guide-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(data, null, 2));
          toast({ title: 'Full study guide downloaded', description: 'Includes all sources, review decisions, library cards, citations, tags and study progress. Keep the file private.' });
        } catch {
          toast({ variant: 'destructive', title: 'Download failed', description: 'Check your connection and sign-in, then try again. No data was changed.' });
        } finally { setBusy(false); }
      }}
    >
      <Download className="h-4 w-4" /> {busy ? 'Downloading…' : 'Download full JSON backup'}
    </button>
  );
}

export function ImportButton({ className = 'btn btn-outline' }: { className?: string }) {
  const { replaceAll } = useStore();
  const { toast } = useToast();
  const input = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<MarginData | null>(null);
  const [openKey, setOpenKey] = useState(0);
  const confirmRef = useRef<HTMLButtonElement>(null);

  const onFile = async (f: File | undefined) => {
    if (!f) return;
    if (!/\.json$/i.test(f.name)) {
      toast({ variant: 'destructive', title: 'Unsupported file', description: 'Import accepts a .json file exported from Margin.' });
      return;
    }
    try {
      const v = validateData(JSON.parse(await f.text()));
      if (typeof v === 'string') throw new Error(v);
      setPending(v);
      setOpenKey((k) => k + 1);
      setTimeout(() => confirmRef.current?.click(), 0);
    } catch (e) {
      toast({ variant: 'destructive', title: 'Import failed', description: (e as Error).message || 'The file is not valid JSON.' });
    } finally {
      if (input.current) input.current.value = '';
    }
  };

  return (
    <>
      <button data-testid="button-import" className={className} onClick={() => input.current?.click()}>
        <Upload className="h-4 w-4" /> Import JSON
      </button>
      <input ref={input} type="file" accept=".json,application/json" className="sr-only" aria-label="Import notebook JSON" onChange={(e) => onFile(e.target.files?.[0])} />
      <Confirm
        key={openKey}
        trigger={<button ref={confirmRef} className="hidden" aria-hidden tabIndex={-1} />}
        title="Replace this notebook?"
        description={
          pending
            ? `The file holds ${pending.sources.length} sources, ${pending.items.length} items and ${pending.attempts.length} study attempts. Importing replaces the entire notebook in your signed-in account, including data on other devices. Download a full JSON backup first if you want to keep it.`
            : ''
        }
        confirmLabel="Replace notebook"
        onConfirm={() => {
          if (pending) {
            replaceAll(pending);
            toast({ title: 'Notebook imported' });
          }
        }}
      />
    </>
  );
}
