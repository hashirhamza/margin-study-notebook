import { Link, useLocation } from 'wouter';
import { useStore } from '@/lib/store';
import { AI_COURSE, ENGINEERING_TRACKS } from '@/lib/ai-engineering';

export function EngineeringGuide() {
  const { data, addSource } = useStore();
  const [, nav] = useLocation();
  const courseQuery = encodeURIComponent(AI_COURSE);
  const hasCourseMaterial = data.sources.some((s) =>
    s.course === AI_COURSE && !s.title.startsWith('Generated starter example · '));

  return (
    <section className="sheet mb-10 p-5 md:p-7" aria-labelledby="engineering-guide">
      <p className="eyebrow">Your study focus · practical skills + concept recall</p>
      <h2 id="engineering-guide" className="font-display mt-2 text-2xl">AI Engineering</h2>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
        LLMs, RAG, and agent workflows. Learn to explain the concepts, then reconstruct the implementation steps from memory.
        Original excerpts remain alongside each draft in Review; only your approvals enter the library.
      </p>
      <p className="mt-3 text-sm text-muted-foreground">
        {hasCourseMaterial ? 'Use your course material as the primary evidence. ' : 'Add your AI Engineering course material to ground this guide. '}
        The optional examples below are generated starter notes,
        not quotations from your course or verified references. Review them carefully, or add your own material instead.
      </p>
      <div className="mt-5 grid gap-5 lg:grid-cols-3">
        {ENGINEERING_TRACKS.map((track) => {
          const title = `Generated starter example · ${track.title}`;
          const source = data.sources.find((s) => s.course === AI_COURSE && s.title === title);
          const items = source ? data.items.filter((i) => i.citations.some((c) => c.sourceId === source.id)) : [];
          const pending = items.filter((i) => i.status === 'pending').length;
          const excerpt = track.text.split('\n\n')[1]?.replace(/^## .+\n/, '') ?? '';
          return (
            <article key={track.id} className="flex flex-col gap-3 border-t pt-4">
              <h3 className="font-display text-lg">{track.title}</h3>
              <p className="text-sm"><strong>Concept recall:</strong> {track.recall}</p>
              <p className="text-sm"><strong>Practical how-to:</strong> {track.practice}</p>
              <figure className="rounded-md bg-background p-3">
                <figcaption className="eyebrow mb-2">Generated starter excerpt · not your source</figcaption>
                <blockquote className="quote text-sm leading-relaxed">{excerpt}</blockquote>
              </figure>
              {source ? (
                <div className="mt-auto flex flex-wrap gap-2">
                  <Link className="btn btn-outline btn-sm" href={`/review?source=${source.id}`}>
                    {pending ? `Review ${pending} drafts` : 'Review decisions'}
                  </Link>
                  <Link className="btn btn-ghost btn-sm" href={`/sources/${source.id}`}>Read source</Link>
                </div>
              ) : (
                <button className="btn btn-outline btn-sm mt-auto self-start" data-testid={`draft-guide-${track.id}`}
                  onClick={() => {
                    const { source: added } = addSource({ title, course: AI_COURSE, text: track.text });
                    nav(`/review?source=${added.id}`);
                  }}>
                  Add example to review
                </button>
              )}
            </article>
          );
        })}
      </div>
      <div className="mt-6 flex flex-wrap gap-2 border-t pt-5">
        <Link className="btn btn-primary" href={`/sources?new=1&course=${courseQuery}`}>Add my course material</Link>
        <Link className="btn btn-outline" href={`/library?course=${courseQuery}&view=howto`}>Approved how-to guides</Link>
        <Link className="btn btn-outline" href={`/study?course=${courseQuery}&focus=recall`}>Concept recall</Link>
        <Link className="btn btn-outline" href={`/study?course=${courseQuery}&focus=practical`}>Practice workflows</Link>
      </div>
    </section>
  );
}
