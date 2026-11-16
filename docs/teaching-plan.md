# Teaching Plan

## Audience

The primary learner knows basic JavaScript and has seen React components and hooks, but may not know browser AI, model lifecycle concepts, streaming, structured output, or capability-based progressive enhancement.

The project should also remain pleasant for an experienced frontend developer to demonstrate live.

## Learning sequence

### Lesson 1: Translator

Teach the smallest task-specific API flow:

1. check a language pair;
2. explicitly prepare a translator after a user action;
3. translate a selected article excerpt;
4. render the result as text;
5. destroy the session.

This is the first lesson because the input, output, and configuration are concrete.

The practical reader uses a bundled fictional German article. Selecting a word
expands the preview to every complete sentence touched within one paragraph.
Pointer release or keyboard selection starts model preparation under user
activation; inference follows a 400 ms pause. Deselection or Escape restores the
original. Translate processes title, introduction, and paragraphs sequentially,
then publishes the complete article. Revert restores German, and selection
previews pause while the retained translation is visible.

The practical view deliberately presents a minimal toolbar with EN/ES/FR and
Translate/Revert. A busy cursor represents pending work; status announcements
are screen-reader-only, and errors appear only when relevant. It has no browser
status panel, enable/disable controls, instructions, or embedded teaching panel.
The separate documentation remains the teaching reference. API lessons not yet
converted keep their current presentation. Changing language resets the reader and session.

Implement practical API and WebMCP experiences on `practical-experiences`.
Complete verification and create a separate commit for each API, including its
tests and documentation, before moving to the next. No additional commit
confirmation is needed. The branch must not be merged without the owner's
explicit instruction.

### Lesson 2: Language Detector

Teach confidence-ranked language detection and how a task-specific expert model can feed a second API without hiding either native call. Keep detection runnable on its own before pairing it with Translator.

The practical example is a local community feed. Detect languages labels the
bundled posts sequentially; submitting a new local post classifies that text.
Both actions reuse the same lifecycle-scoped detector and require a user action
before preparation. Labels expand to ranked confidence details. The 80% label
threshold is an example display policy; uncertain or residual results never set
a confident language attribute on the post. Cancel preserves completed labels,
leaves unfinished posts retryable, and rejects late results. Posts remain readable
and can be added locally when native inference is unavailable. No backend,
translation chaining, persistence, or external posting is part of this lesson.

### Lesson 3: Summarizer

Introduce task options, longer input, model preparation, and a reusable task session. Keep the first implementation non-streaming, then add streaming as a clearly marked extension.

The practical example is a local repair-café discussion. Catch me up summarizes
all replies as a snapshot, with plain-text output above the unchanged thread.
The English context asks the model to distinguish decisions from proposals and
open questions; the AI label and visible source do not imply guaranteed accuracy.
Adding a local reply cancels work on the old snapshot and marks a prior summary
stale without automatically regenerating it. Explicit refresh reuses the session.
Cancel keeps the previous summary; Dismiss removes it and restores focus to the
catch-up action. Empty output and errors leave the conversation intact.

### Lesson 4: Prompt API

Introduce the browser's general language model, system instructions, session lifecycle, cancellation, and the difference between free-form and structured output.

The practical example compares three fictional headphones using a small bundled
set of facts. The same data renders the product cards and seeds the system
message. Suggested questions only populate the composer; Ask prepares the model
and requests an answer. Missing facts should be acknowledged rather than invented.
Each question clones an untouched base session so answers remain independent;
the fork is destroyed in a finally block. The base is reused until unmount.
Cancel or Escape preserves the last completed question/answer; Dismiss cancels
pending work and returns focus to the composer. Grounding is an instruction,
not a correctness guarantee. Image and streaming are practical extensions on the same page, separated by
headings and dividers. The image example drafts alt text from a local file,
checks image capability separately, and keeps previewing independent of inference.
The streaming example builds a study plan progressively with Stop preserving
incomplete output. Each owns and cleans up its own model session. Token counters
and schema-constrained output remain follow-up lessons.

### Lesson 5: Writer

Teach generated drafts, expected input and output languages, context, tone, format, and length as an experimental lesson. Keep generated text editable and require an explicit user action before replacing input.

The practical example drafts an announcement for a fictional community event.
Name, time, and place are required; details are optional. Draft announcement
prepares the model after a user action and supplies the event fields as context.
The generated suggestion remains separate until Use draft explicitly replaces
the editable announcement and focuses it. Manual editing remains available
while inference runs and when Writer is unavailable. Changing event facts aborts
pending work and invalidates suggestions while preserving the user's editor.
The page labels Writer experimental; setup and lifecycle details stay in docs.

### Lesson 6: Rewriter

Teach transformation of existing text separately from generation. Make length and tone changes visible, preserve the original input, and label the API's developer-trial status.

The practical example edits a fictional project-group message. Choose More
formal, More casual, Shorter, or Longer and request a separate candidate. Apply
replaces the message and focuses the editor; Undo restores its exact previous
value until manual editing begins. Changing the source or setting invalidates
the candidate and cancels work. Availability checks match the selected immutable
setting, and the shared reset lifecycle destroys unused sessions. Writer and
Rewriter share their stateless suggestion panel, not their API orchestration.

### Lesson 7: Proofreader

Teach an experimental API separately and label its status honestly. The UI must distinguish missing browser support from an input with no suggested changes.

The practical example checks a fictional neighborhood-café review. Check writing
keeps the review text intact and underlines returned correction ranges. Hover,
focus, or tap an underline to inspect its proposed replacement; missing-text
markers and deletions are represented without changing the review. Edit review
returns to the original text and clears old annotations. There are deliberately
no actions to apply corrections in this tab. Experimental access and missing
explanations are documented separately; the main surface stays minimal.

### Lesson 8: WebMCP Declarative API

Teach how semantic HTML forms can become agent tools through annotations. Keep the human-visible form primary, show agent activation and cancellation states, and explain the origin-trial boundary.

The practical example is a local community repair desk. An annotated form
collects a name, item category, and problem description. An assistant can pre-fill
it; the person reviews the same values before Add request commits them to the
visible local queue. Clear form resets a pending fill without clearing the queue.
No auto-submit toggle, email, scheduling promise, external submission, or model
inference is part of this example. Event handling follows the current modelContext
target while retaining compatibility with older window-dispatching trials.

### Lesson 9: WebMCP Imperative API

Teach `document.modelContext`, explicit tool schemas, execution, cleanup, permissions, and user-visible side effects. Keep this track separate from built-in model inference: WebMCP exposes website capabilities to browser agents; it does not itself run a Chrome AI model.

The practical example is a weekend packing checklist. People add items and
check them off; listPackingItems, addPackingItem, and setPackingItemPacked expose
the same state and commands to agents. Read before writing to obtain current ids.
Repeated names reuse an item and explicit packed booleans make retries predictable.
Tool input is validated beyond JSON Schema, output marks user text as untrusted,
and mount cleanup unregisters all three tools. No travel booking, purchases,
persistence, or model inference is involved.

#### WebMCP track visibility (feature flag)

The WebMCP track (Lessons 8 and 9) is appended after the core lessons by
default. It lives behind the `VITE_WEBMCP` app-level flag, which defaults on:
an unset value on a fresh clone shows the full ten-tab curriculum.

To trim the track for a shorter demo focused on on-device inference, set
`VITE_WEBMCP=false` in a local `.env` file (see `.env.example`) and restart
the dev server. When enabled (the default), the WebMCP tab is appended after
the core lessons — existing lesson numbers stay stable — and a divider plus
group label separate it from the built-in-AI lessons to make clear that
WebMCP exposes website tools to browser agents rather than running a Chrome
model.

See `docs/webmcp-environment.md` for the Chrome flag, the supported
verification tool, and the deployed-environment setup (origin isolation,
permissions policy, origin-trial token placement) this track needs.

### Lesson 10: Production patterns

After the four APIs are understandable independently, add focused examples for:

- download progress;
- streaming and cancellation;
- structured output validation;
- safe output rendering;
- deterministic browser fixtures;
- session reuse and cleanup;
- graceful unsupported-browser behavior.

## Coverage rule

The roadmap covers every Chrome AI or agentic-web API that Chrome documents publicly, even when it is only in a developer trial, origin trial, or early preview. Availability controls when a lesson can be run, not whether it is recorded in the curriculum.

Do not guess at APIs mentioned only inside private Early Preview Program material. Track those as unnamed watchlist items in `docs/api-scope.md`, then add a lesson when Chrome publishes an explainer or official documentation that can be cited and tested.

## Shape of each lesson

Every lesson should expose the same learning landmarks without forcing identical implementation:

1. **What this API is for** — one short paragraph.
2. **Browser status** — visible capability and model state.
3. **Input** — one focused task.
4. **Run** — an explicit user action.
5. **Output** — plain, inspectable result.
6. **Code path** — links or labels naming the adapter, hook, and component.
7. **Important lifecycle note** — creation, reuse, cancellation, or cleanup.
8. **Try a failure state** — deterministic in development where practical.

## Simplicity standard

A learner should be able to answer these questions after reading one feature folder:

- Where is the native Chrome API called?
- Which React hook owns the session?
- Which component displays the state?
- What happens when the API is unavailable?
- When is the session destroyed?

If answering one question requires searching unrelated feature folders, the architecture needs simplification.

## Teaching versus production

The examples must be correct, but they do not need to include every production concern in lesson one. Complexity should be introduced progressively and named when it appears.

Use two labels in documentation and the UI:

- **Core example:** the minimum correct API lifecycle.
- **Production extension:** resilience, validation, streaming, persistence, or optimization added after the core concept.

This separation prevents production hardening from hiding the native API.
