import { useState } from 'react';
import { Confirm } from './bits';
import { downloadText, STORAGE_KEY, validateData } from '@/lib/storage';
import { useStore } from '@/lib/store';
import { uid, type MarginData } from '@/lib/model';

export function LegacyNotebook() {
  const { data, replaceAll, status } = useStore();
  const [imported, setImported] = useState(false);
  const [raw, setRaw] = useState(() => {
    try { return window.localStorage.getItem(STORAGE_KEY); } catch { return null; }
  });
  if (!raw) return null;
  let legacy: MarginData | null = null;
  try {
    const parsed = validateData(JSON.parse(raw));
    if (typeof parsed !== 'string') legacy = parsed;
  } catch { /* Always offer raw recovery, never overwrite or discard unreadable data. */ }

  const migrate = () => {
    if (!legacy) return;
    const sourceIds = new Map(legacy.sources.map((s) => [s.id, uid()]));
    const itemIds = new Map(legacy.items.map((i) => [i.id, uid()]));
    replaceAll({
      ...data,
      sources: [...data.sources, ...legacy.sources.map((s) => ({ ...s, id: sourceIds.get(s.id)! }))],
      items: [...data.items, ...legacy.items.map((i) => ({
        ...i, id: itemIds.get(i.id)!,
        citations: i.citations.map((c) => ({ ...c, sourceId: sourceIds.get(c.sourceId)! })),
      }))],
      attempts: [...data.attempts, ...legacy.attempts.map((a) => ({ ...a, id: uid(), itemId: itemIds.get(a.itemId)! }))],
    });
    setImported(true);
  };

  return (
    <section className="sheet mb-6 space-y-3 border-primary/40 p-6" aria-labelledby="legacy-heading">
      <h2 id="legacy-heading" className="font-display text-xl">Recover old browser notes</h2>
      <p className="text-sm leading-relaxed text-muted-foreground">
        An earlier notebook is still stored on this device without account protection.
        Import it only if it belongs to you. Importing adds copies to your signed-in account and preserves your existing account data and approval decisions.
        The old browser copy stays until you explicitly delete it below.
      </p>
      <div className="flex flex-wrap gap-2">
        <button className="btn btn-outline" onClick={() => downloadText('margin-legacy-notebook.json', raw)}>Download old browser JSON</button>
        {legacy && !imported && (
          <Confirm danger={false}
            trigger={<button className="btn btn-primary" disabled={status.kind !== 'ok'}>Import browser notebook into my account</button>}
            title="Are these your private notes?"
            description={`Only import a notebook you own. This adds copies of ${legacy.sources.length} sources, ${legacy.items.length} review/library items and ${legacy.attempts.length} study attempts. Repeating an import adds duplicate copies.`}
            confirmLabel="Import my browser notes" onConfirm={migrate} />
        )}
        <Confirm trigger={<button className="btn btn-outline" disabled={status.kind !== 'ok'}>Delete old browser copy</button>}
          title="Delete the old local copy?"
          description="This deletes the original, unprotected notebook from this browser only. Account data is not deleted. Wait until an import says Saved to account, or download the old JSON first. This local deletion cannot be undone."
          confirmLabel="Delete browser copy"
          onConfirm={() => {
            try { window.localStorage.removeItem(STORAGE_KEY); setRaw(null); }
            catch { window.alert('This browser would not allow the old copy to be deleted.'); }
          }} />
      </div>
      {imported && <p role="status" className="text-sm">{status.kind === 'ok' ? 'Imported notes saved to your account. You can now delete the old browser copy.' : 'Saving imported notes to your account… Keep this page open.'}</p>}
      {!legacy && <p className="text-sm text-destructive">The old notebook could not be validated. Download the original JSON for recovery; nothing has been changed.</p>}
    </section>
  );
}
