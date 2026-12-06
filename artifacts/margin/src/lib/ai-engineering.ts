/** Optional, explicitly authored examples. Never presented as the learner's own sources. */
export const AI_COURSE = 'AI Engineering';

export const ENGINEERING_TRACKS = [
  {
    id: 'llms',
    title: 'LLMs: prompt, measure, iterate',
    recall: 'Recall tokens, context windows, structured outputs, and evaluation.',
    practice: 'Build a small prompt evaluation loop before changing the model.',
    text: `# Generated starter example — LLM engineering
# Authored example, not supplied course material; verify or replace before approval

## Context window
A context window is the token budget a model can handle for a request, subject to the model's input and output limits. Count instructions, retrieved passages, conversation history, and the intended output when planning a request.

## Structured output
Structured output is an output format constrained to a specified structure, such as a JSON schema. Validate the returned structure in application code and handle validation errors explicitly; a valid structure does not guarantee a factually correct answer.

## How to evaluate a prompt change
1. Define one task and write a small set of representative inputs, expected outcomes, and failure cases.
2. Fix a baseline prompt, model configuration, and scoring rubric.
3. Run the baseline and retain each input, output, score, latency, and cost estimate.
4. Change one variable and run the same evaluation set again.
5. Compare results, inspect failures, and retain the change only if it meets the task's acceptance criteria.

## Question to investigate
Which failures in your evaluation set come from missing context, unclear instructions, or an unsuitable output format?`,
  },
  {
    id: 'rag',
    title: 'RAG: retrieve, ground, evaluate',
    recall: 'Recall embeddings, retrieval, grounding, and retrieval versus answer quality.',
    practice: 'Trace a question from source ingestion to a cited answer.',
    text: `# Generated starter example — RAG
# Authored example, not supplied course material; verify or replace before approval

## Retrieval-augmented generation
Retrieval-augmented generation is a workflow that retrieves relevant source passages and supplies them as context for a model response. Retrieved context can support an answer, but retrieval alone does not guarantee that the answer is correct.

## Embeddings
Embeddings are numerical representations used to compare text or other data. In a retrieval workflow, an embedding model can represent a query and source chunks so the system can search for similar representations.

## How to build and evaluate a grounded RAG workflow
1. Collect permitted source documents and retain their document identifiers and locations.
2. Split documents into chunks while preserving text, headings, and source metadata.
3. Index the chunks with a retrieval method appropriate to the task, such as lexical, vector, or hybrid search.
4. Retrieve candidate chunks for a test question and inspect whether they contain the required evidence.
5. Supply selected passages to the model with instructions to cite evidence and state when the evidence is insufficient.
6. Check that answer claims are supported by the cited passages.
7. Evaluate retrieval and answer quality separately using representative questions, including unanswerable cases.

## Question to investigate
If the right passage is retrieved but the answer is unsupported, what should you inspect before changing chunk size?`,
  },
  {
    id: 'agents',
    title: 'Agents: tools, state, and control',
    recall: 'Recall tool calls, workflow boundaries, state, and stop conditions.',
    practice: 'Build a bounded tool workflow with validation and human approval.',
    text: `# Generated starter example — agent workflows
# Authored example, not supplied course material; verify or replace before approval

## Tool calling
Tool calling is a mechanism by which a model requests an application-defined operation using structured arguments. Application code must validate arguments, enforce permissions, execute the operation, and return the result; a model request is not authorization.

## Bounded agent workflow
A bounded agent workflow is an execution loop with explicit limits on actions, runtime, or cost and a defined stopping condition. The application retains control over allowed tools, state transitions, and recovery from failures.

## How to implement a safe tool workflow
1. Define the task, allowed tools, input schemas, and success criteria.
2. Decide whether a fixed workflow is sufficient before introducing an open-ended loop.
3. Validate each requested tool call and check the user's permission before execution.
4. Require explicit human approval before consequential external actions such as sending messages or deleting records.
5. Record tool inputs, outputs, errors, and state transitions without logging secrets.
6. Apply timeouts, bounded retries, and limits on steps and cost; stop on completion or when a limit is reached.
7. Test tool errors, repeated calls, missing permissions, and instructions embedded in untrusted tool results.

## Question to investigate
What prevents a retry from executing the same consequential action twice?`,
  },
] as const;
