import { extractItems } from './extract';
import { type MarginData, type Source, SCHEMA_VERSION } from './model';

const S1 = `# Spacing and retrieval

## Retrieval practice
Retrieval practice is the act of pulling information out of memory rather than putting it back in by rereading. Each successful recall changes the memory itself, making the next recall easier. In classroom studies, students who took a short practice test after reading remembered more a week later than students who reread the same passage twice.

## The spacing effect
The spacing effect is the finding that study sessions spread across days produce more durable memory than the same total time massed into one sitting. Cramming feels productive because the material is fresh, but much of it fades within days.

## Desirable difficulty
Desirable difficulty refers to a learning condition that feels harder in the moment but improves long-term retention. Spacing, interleaving, and testing all slow apparent progress while strengthening what remains. Not every difficulty is desirable: confusion without feedback mostly produces errors.

## Interleaving
Interleaving is the practice of mixing different problem types within one session instead of finishing all of one type before starting the next. It forces the learner to choose a strategy for each problem, which is the skill an exam actually tests.

## How to run a spaced review session
1. Close your notes and write down everything you remember about one topic.
2. Open your notes and mark what you missed or got wrong.
3. Restudy only the marked parts.
4. Schedule the next attempt two or three days later, then widen the gap.`;

const S2 = `# How memory is organised

## Working memory
Working memory is a limited system that holds and manipulates a small amount of information for a few seconds. It consists of a phonological loop for sound, a visuospatial sketchpad for images, and a central executive that directs attention between them.

## Encoding, storage, retrieval
Memory formation is usually described as a process with three stages. First, encoding transforms an experience into a form the brain can store. Then, storage maintains that trace over time. Finally, retrieval brings the trace back into awareness when a cue calls for it.

## Elaboration
Elaboration means connecting new information to things you already know. Asking why a fact is true, or how it relates to an earlier idea, creates more retrieval routes to the same memory.

## The forgetting curve
The forgetting curve is a description of how quickly unrehearsed information is lost. Hermann Ebbinghaus measured it on himself in the 1880s, using lists of nonsense syllables, and found the steepest loss in the first day.

## Open question
Why do some memories survive decades without any deliberate review? Emotional significance and repeated incidental retrieval are both candidate explanations, and the lecture left this unresolved.`;

const S3 = `# Reading for understanding

## The illusion of fluency
The illusion of fluency is the mistaken feeling that you know something because it looks familiar when you read it again. Recognition is easier than recall, so rereading can make weak knowledge feel strong.

## Self-explanation
Self-explanation refers to describing, in your own words, why each step of an argument or worked example follows from the last. Gaps in the explanation show exactly where understanding breaks down.

## Before you read
1. Read the headings and write one question for each.
2. Read one section without highlighting.
3. Close the text and answer your question from memory.
4. Reopen the text to check, and correct your answer in the margin.

## Notes in the margin
A margin note should record your own question or connection, not a copy of the sentence beside it. Copying feels like work but asks little of memory.

What is the difference between recognising an idea and being able to explain it?`;

export function buildDemo(): Pick<MarginData, 'sources' | 'items'> {
  const now = Date.now();
  const defs: [string, string, string, string[], number][] = [
    ['demo-src-spacing', 'Spacing and retrieval — lecture notes', 'Cognitive Psychology 210', ['memory', 'study-strategy'], 4],
    ['demo-src-memory', 'How memory is organised — reading summary', 'Cognitive Psychology 210', ['memory', 'theory'], 4],
    ['demo-src-reading', 'Reading for understanding — seminar handout', 'Study Skills Seminar', ['reading', 'study-strategy'], 0],
  ];
  const texts = [S1, S2, S3];
  const sources: Source[] = [];
  const items = defs.flatMap(([id, title, course, tags, approve], i) => {
    const src: Source = { id, title, course, text: texts[i], createdAt: new Date(now - (3 - i) * 86400000).toISOString(), isDemo: true };
    sources.push(src);
    return extractItems(src, tags).map((it, j) => ({
      ...it,
      id: `${id}-item-${j}`,
      isDemo: true,
      status: j < approve ? ('approved' as const) : ('pending' as const),
    }));
  });
  return { sources, items };
}

export function demoData(): MarginData {
  return { version: SCHEMA_VERSION, ...buildDemo(), attempts: [] };
}
