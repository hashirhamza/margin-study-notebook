import { useEffect, useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { type Item, ITEM_TYPES, type ItemType, TYPE_LABEL } from '@/lib/model';
import { useStore } from '@/lib/store';

export function ItemEditor({ item, open, onOpenChange }: { item: Item | null; open: boolean; onOpenChange: (o: boolean) => void }) {
  const { updateItem } = useStore();
  const { toast } = useToast();
  const [title, setTitle] = useState('');
  const [type, setType] = useState<ItemType>('concept');
  const [body, setBody] = useState('');
  const [tags, setTags] = useState('');

  useEffect(() => {
    if (item && open) {
      setTitle(item.title);
      setType(item.type);
      setBody(item.body);
      setTags(item.tags.join(', '));
    }
  }, [item, open]);

  if (!item) return null;

  const save = () => {
    if (!title.trim() || !body.trim()) return;
    updateItem(item.id, {
      title: title.trim(),
      type,
      body: body.trim() === item.body.trim() ? item.body : body.trim(),
      tags: Array.from(new Set(tags.split(',').map((t) => t.trim().toLowerCase().replace(/^#/, '')).filter(Boolean))),
    });
    toast({ title: 'Item updated', description: 'Original excerpts remain attached as citations.' });
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto bg-card sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl font-medium">Edit item</DialogTitle>
          <DialogDescription>
            Changing the body marks it <em>user-edited</em>. The exact source excerpts are kept unchanged below it.
          </DialogDescription>
        </DialogHeader>
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            save();
          }}
        >
          <label className="block space-y-1.5">
            <span className="eyebrow">Title</span>
            <input data-testid="input-item-title" className="field" value={title} onChange={(e) => setTitle(e.target.value)} required />
          </label>
          <label className="block space-y-1.5">
            <span className="eyebrow">Type</span>
            <select data-testid="select-item-type" className="field" value={type} onChange={(e) => setType(e.target.value as ItemType)}>
              {ITEM_TYPES.map((t) => (
                <option key={t} value={t}>
                  {TYPE_LABEL[t]}
                </option>
              ))}
            </select>
          </label>
          <label className="block space-y-1.5">
            <span className="eyebrow">Body</span>
            <textarea data-testid="input-item-body" className="field font-read min-h-[160px] leading-relaxed" value={body} onChange={(e) => setBody(e.target.value)} required />
          </label>
          <label className="block space-y-1.5">
            <span className="eyebrow">Tags (comma separated)</span>
            <input data-testid="input-item-tags" className="field font-mono text-sm" value={tags} onChange={(e) => setTags(e.target.value)} placeholder="memory, exam-2" />
          </label>
          <DialogFooter className="gap-2">
            <button type="button" className="btn btn-outline" onClick={() => onOpenChange(false)}>
              Cancel
            </button>
            <button type="submit" data-testid="button-save-item" className="btn btn-primary">
              Save changes
            </button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
