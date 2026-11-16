# Architecture

## Goal

Make the native Chrome AI APIs easy to locate, explain, run, and compare. The architecture must support real browser lifecycle concerns without making learners understand the entire application first.

## Technology decision

Use Vite, React, TypeScript, and Tailwind CSS.

Vite keeps the project focused on browser APIs. Next.js would introduce server/client boundaries, routing conventions, and framework behavior that are unrelated to the first learning objective. A backend is unnecessary because Chrome performs the supported work on the user's device.

Tailwind keeps styling visible beside the teaching markup without adding a second component styling system. Use utility classes by default. Do not add inline React `style` props, CSS-in-JS, or CSS Modules. Keep the global stylesheet limited to Tailwind setup, global defaults, and browser selectors that Tailwind cannot express clearly. Use SCSS only when plain CSS cannot express a necessary rule cleanly.

## Dependency direction

```text
Presentation component
        ↓ props and user events
Feature hook  ──────→  useChromeAiSession
        ↓                  capability, download, session ref,
        ↓                  abort, request state machine
        ↓ typed function calls
Chrome API adapter
        ↓ native browser global
Chrome built-in AI API
```

Dependencies only point downward. The adapter must not import React. Presentation components must not access Chrome globals, storage, or session objects.

`useChromeAiSession` sits beside the feature hook rather than below the adapter. It never touches a Chrome global itself: the feature hook passes it the adapter's `availability` and `create` functions, so the direction of knowledge still runs from the slice into the shared module.

## Source shape

```text
src/
├── theme/
│   ├── accent.ts                    DemoAccent and every accent class map
│   └── field-styles.ts              class strings repeated across demo forms
├── app/
│   ├── app.tsx                      composition only
│   ├── navigation.ts                route ids and section metadata
│   ├── demo-registry.ts             the demo list, accents, visibility
│   ├── feature-flags.ts             import.meta.env reads
│   ├── hooks/                       use-hash-route, use-demo-tab-list, use-route-focus
│   └── layout/                      sidebars, header, mobile nav toggle
├── chrome-ai/
│   ├── shared-types.ts              capability and request vocabulary
│   ├── browser-globals.ts           readBrowserApi, withDownloadMonitor
│   └── use-chrome-ai-session.ts     the lifecycle shared by every AI feature
├── components/                      capability status, demo section, output panel
├── docs/
│   ├── documentation-content.ts     article and guide data
│   ├── documentation-page.tsx       picks article or guide for a section id
│   ├── documentation-accents.ts     accent per documentation section
│   ├── components/                  article-page, guide-page, exercise-card, …
│   └── hooks/                       use-copy-to-clipboard
├── features/
│   ├── translator/
│   │   ├── translator-api.ts        native Translator calls and options
│   │   ├── use-translator.ts        the translate call plus its own state
│   │   ├── translator-demo.tsx      form, submit handler, output
│   │   └── translator.test.tsx
│   ├── summarizer/ prompt/ writer/ rewriter/ proofreader/
│   ├── language-detector/
│   └── webmcp-declarative/ webmcp-imperative/
├── index.css
└── main.tsx
```

Add each feature slice when its lesson is implemented. Do not create empty folders or shared modules ahead of a second caller.

Two folders exist for scaffolding a learner never reads while studying an API: `theme/` for anything that only decides how something looks, and `app/` for routing, layout, and the demo registry. Adding a demo means extending an array in `demo-registry.ts`; it does not mean editing `app.tsx`.

`index.css` is the single global styling entry point. A feature-specific stylesheet is an exception for a browser selector or behavior that is impractical to express with Tailwind, not the default way to style a component.

## Responsibility boundaries

### API adapter

One adapter represents one native Chrome API. It owns:

- native global access;
- availability and session creation options;
- the direct API operation;
- native result normalization when necessary;
- session destruction primitives.

It does not own React state, UI messages, DOM rendering, or lesson navigation.

### Feature hook

One hook coordinates one feature lifecycle. It owns:

- the actual API operation, written out with its own options object;
- the result type and the name the demo sees it under;
- any per-feature rule about when the session must be replaced;
- public actions used by the demo component.

It delegates the parts every AI feature shares to `useChromeAiSession`: capability state, download progress, the session reference and its destruction, the abort controller, and the running/success/canceled/error transitions.

It does not render JSX or combine unrelated APIs. Split independent effects or lifecycles instead of creating one all-purpose controller hook.

### Shared session hook

`useChromeAiSession` owns the lifecycle plumbing, not the lesson. It receives the adapter's `availability` and `create` functions and returns the capability and request state, the result of the last run, and `run`, `cancel`, and `discardSession`. It is generic over both the session and the result type, so a feature that returns `DetectionResult[]` and one that returns a string share it without either becoming the general case.

It must not branch on which API it is serving. Per-feature needs enter through
neutral options: `resetKey` for fixed configuration changes (Translator language
pairs and Rewriter settings), and `keepPreviousResult` for showing a completed
Prompt answer while a replacement runs. `discardSession()` remains available for
an explicit discard within the same configuration. If a change would require an
`if` on a specific API inside this hook, it belongs in the feature slice instead.

### Presentation component

A demo component owns the visible teaching example. It receives state and actions from its hook, renders semantic controls, and explains what the learner is observing.

Extract a child component when it has a distinct UI responsibility or makes the parent easier to read. Do not fragment a five-line piece of markup solely to increase the component count.

## State model

Use a small explicit state vocabulary:

```text
checking → unavailable | downloadable | ready
downloadable → downloading → ready
ready → running → success | canceled | error
```

Keep capability state separate from request state. Do not encode every feature into one global state machine.

Every demo allows submitting while the capability is `downloading`: the request waits for the download it joins. A submit button disabled mid-download looks broken, and the seven demos previously disagreed about this.

Use local React state by default. Use a reducer only when transitions become easier to understand than independent state values. Do not add a global state library for independent demos.

## Session ownership

Each feature owns its session for the lifetime of the component using it, through `useChromeAiSession`. The session is destroyed on unmount or replacement.

Do not use a process-wide singleton. A lifecycle-scoped session is easier to test, explain, and clean up.

## Abstraction rule

Prefer a small amount of duplication between the first API examples. A generic `useChromeAI()` hook that also owned the prompt, the options, and the result shape would hide the concepts the repository exists to teach.

Extract shared behavior only when:

1. at least two implemented features contain the same concept;
2. the shared name is clearer than the duplicated native calls;
3. a learner can still find the actual Chrome API invocation quickly;
4. tests become simpler rather than more indirect.

### Where the line was drawn

Seven implemented AI features met that bar, so the shared lifecycle now exists. The dividing question is what a reader opens a file to see:

| Stays visible in the slice | Moved to a shared module |
| --- | --- |
| each adapter's own `availability(options)` and `create({...})` calls and its options object | reading the browser global and attaching the `downloadprogress` listener (`browser-globals.ts`) |
| `session.summarize(input, {...})` and the result it produces | capability probing, download progress, session destruction, abort, request state (`use-chrome-ai-session.ts`) |
| the form, its `onSubmit`, `preventDefault`, and the `canRun` expression | the class strings those elements repeat (`theme/field-styles.ts`) |
| which demos exist and what each teaches | how a demo gets its accent color (`theme/accent.ts`, `app/demo-registry.ts`) |

The duplication in the left column is deliberate and must survive future refactors. The duplication that used to exist in the right column had already drifted into three behavioral inconsistencies between demos — a submit button that worked mid-download in three demos but not the other four, double sessions on double-submit in four hooks, and refs left pointing at destroyed sessions in six — which is the concrete argument for consolidating it.

When adding an eighth AI feature, write the slice against `useChromeAiSession` rather than copying an existing hook's plumbing.

## React practices

- Put user-triggered work in event handlers rather than effects.
- Use effects only to synchronize with browser lifecycle concerns.
- Derive values during render instead of mirroring state.
- Keep effect dependencies complete and narrow.
- Avoid `useMemo`, `useCallback`, context, reducers, and memoization until they solve an observable readability or performance need.
- Use explicit component variants instead of growing boolean-prop APIs.
- Prefer direct imports over barrel files.
- Keep browser-only modules conditionally loaded if loading them eagerly would increase the initial bundle or execute unsupported globals.

## Comments

Comments should answer one of these questions:

- Why is this Chrome option required?
- Why is this session created or destroyed here?
- Why is an output or input treated as untrusted?
- What browser state is difficult to infer from the code?
- What teaching decision intentionally avoids a production abstraction?

Comments should not narrate assignments, JSX, or standard hook syntax.

## Translator article reader

The Translator slice keeps article content immutable. A local selection
controller snapshots paragraph offsets, expands them with German sentence
segmentation, debounces user selection, and guards
results with a revision before rendering a temporary React-owned span. It
restores the browser range after rendering and recognizes its own selection
updates. It never mutates React-owned DOM content directly.

The shared session hook exposes cancellable `prepareSession()` so user activation
can prepare a model without inference. In the practical reader, pointerup or
keyup on a valid selection triggers preparation before the debounce so Chrome
receives user activation. An article action can join this preparation; clearing
the selection cancels inference while retaining reusable preparation.
`run()` returns its completed result as well as maintaining observable state,
and checks abort state before publishing even if a native promise ignores abort.
The feature hook provides distinct selection and sequential article operations;
only the reader decides when to display a result.

## Reuse across practical experiences

`DemoFrame` is the shared presentation boundary for a section, its accent, title,
description, and busy cursor/semantics. It has two concrete callers: the minimal
Translator reader and `DemoSection`, which composes lesson-specific availability
and lifecycle details around the frame. Future practical API and WebMCP demos
can use the frame directly without inheriting instructional UI.

Keep a demo's form, submit handler, output placement, and native calls inside its
feature. Use existing theme exports for repeated visual choices, and use
`useChromeAiSession` for model capability, preparation, abort, and cleanup.
WebMCP tool registration is a separate lifecycle and does not belong in the
model-session hook.

Extract another shared behavior only after two actual features need it and the
result is easier to read than the direct implementations. Sentence expansion,
DOM selection restoration, and article translation currently belong only to
Translator; they stay local until another feature demonstrates the same need.
Avoid a universal AI hook, configurable demo factory, or global session/state
store merely to anticipate later APIs. Verify each new native workflow with
behavioral tests and supported-browser evidence; visual reuse is not evidence
that a different API works.

## Practical community feed

The Language Detector feature separates the native operation (`useLanguageDetector`),
local post orchestration (`useCommunityFeed`), confidence policy (`describeLanguage`),
and post presentation. The shared session hook returns each operation's result so
sequential posts can retain independent labels; it never knows about posts.
Post updates are guarded by a feature-owned revision and retain the original text.
Cancel keeps completed labels and lets the user retry only unfinished posts.

The registry's optional `presentation` metadata selects practical or lesson
framing. Translator and Language Detector mark themselves practical, and App
reads this metadata rather than growing conditions based on individual API ids.
Unspecified entries keep the existing lesson header. Future practical API and
WebMCP conversions should update their registry entry, not add an App branch.


## Shared Escape handling

`useEscapeAction` owns the document listener for an enabled UI action and reads
its current callback through an Effect Event. Translator article cancellation,
Language Detector, and Summarizer share this small UI behavior. Each feature
retains responsibility for invalidating requests and aborting its own work;
the helper does not know about APIs, sessions, or result state.


## Practical discussion summary

`useSummarizer` retains the native summarize call and task context; the shared
session owns preparation, reuse, abort, and destruction. `useDiscussionSummary`
owns the local reply list and a summary tied to a reply-count snapshot. Its
revision invalidates results when replies change, work is canceled, output is
dismissed, or the feature unmounts. Adding replies never starts inference.
`DiscussionThread` renders only source replies; the demo owns the composer and
focus restoration. Model output remains plain text. No thread state or summary
is persisted, and no discussion-specific state enters the shared session hook.


## Grounded product comparison

Prompt uses one immutable, bundled product dataset for visible cards and the
serialized system context. `usePrompt` keeps native clone and prompt calls
explicit. The lifecycle hook owns the untouched base session; each operation
clones it, passes the operation signal to clone and prompt, and destroys the
fork in a finally block. A late clone checks abort before inference and is still
destroyed. Questions never append to the base, avoiding hidden conversational
history or growing context across repeated questions. The result pairs the
submitted question with its answer atomically, so editing a draft cannot relabel
old output. Shared request ownership rejects late results after cancel, Dismiss,
or cleanup. Product markup and form/focus behavior remain in presentation.


## Prompt image and streaming examples

The Prompt page composes three independent examples separated by headings and
rules. Product comparison retains its original data and request behavior.
Image and streaming adapters declare their own modality checks, native create
options, and instructions. Each example owns a lazy base session through
`useChromeAiSession` and destroys question forks in finally. No new generic AI
controller, global session, or framework is introduced.

Image selection creates only a local object URL. Its effect revokes that URL on
replacement and unmount. File replacement/removal invalidates inference through
the shared abort signal and clears the old result. The native prompt receives
the selected File in an image message after the preview has loaded. PNG, JPEG,
and WebP up to 10 MB are this example's input policy, not a Chrome-wide limit.

Streaming explicitly reads `promptStreaming()` chunks in the feature hook,
concatenates deltas, and checks abort after every read before publishing partial
state. The reader lock is released and the fork destroyed in finally. Stop keeps
partial text labeled incomplete; a new run starts fresh. Dismiss and unmount
cannot revive output through late chunks. Per-chunk text is not a live region;
polite status announcements report operation changes without reading every token.


## Output spacing and scroll containment

Prompt examples trim only trailing whitespace when rendering output. The raw
stream accumulator is retained so spaces and newlines between chunks are never
lost. Interior formatting remains visible; no Markdown/HTML parser is involved.
The main scroll container is positioned relatively so absolutely positioned
screen-reader-only labels/statuses are contained by it. Otherwise their static
positions can contribute to outer-document overflow below the viewport-height
shell, even though the visible content scrolls inside main.


## Event announcement editor

Writer receives a fixed document task plus context serialized from four event
fields. `useWriter` owns only native generation state through the shared session
lifecycle. The presentation owns the event facts and the user's announcement.
A generated suggestion cannot replace the editor until Use draft is clicked.
Editing facts clears the suggestion and aborts pending work; editing the final
announcement does not interfere with a separate suggestion. A new generation,
error, cancellation, or late response never changes user-authored text.
The existing plain-text theme fields and Escape handler are reused. This does
not introduce a generic drafting controller ahead of the later Rewriter lesson.


## Message rewriting and shared suggestion presentation

Rewriter keeps the message, selected change, and one reversible Apply in its
presentation. Changing the message or setting invalidates the separate candidate
and aborts pending work before updating input. Apply replaces text only explicitly;
Undo restores the exact previous message until manual editing clears that undo
entry. Nothing is sent or persisted.

`useRewriter(change)` passes the exact setting into availability/create and the
shared reset key. Switching settings destroys the old immutable session and
re-probes; creation remains lazy until Rewrite. The native rewrite call and its
context stay in the hook. This replaces the old default-only probe and imperative
session-discard sequence with the existing lifecycle boundary.

Writer and Rewriter now compose `DraftSuggestion` and `ExperimentalBadge`.
These components own only presentation. Each feature still owns its form,
submission, native calls, candidate invalidation, replacement policy, and focus.
The suggestion panel renders text and calls supplied actions; it has no AI state
or configurable session logic.


## Inline review proofreading

Proofreader owns one local review and renders it in one surface: a textarea
while editing, then the exact submitted string with React-rendered underlines
after Check writing. Edit review clears the snapshot and returns focus to the
unchanged source. No corrected alternative, Apply, accept/dismiss correction,
or automatic replacement exists in this example.

`useProofreader` keeps native results paired with their source. Its clear action
aborts pending work and removes annotations before editing. The pure range
helper validates UTF-16 boundaries, rejects invalid/split-surrogate offsets,
sorts a copy, and groups overlaps without duplicating source text. Empty ranges
use small insertion markers; deletion suggestions leave the source visible.
Invalid ranges are reported rather than underlining an unrelated phrase.

The local annotation controller opens a correction box on hover, keyboard focus,
or tap. A short leave delay permits moving the pointer into the box; Escape or
an outside click closes it. Timers and document listeners are cleaned up when
annotations unmount. The box contains only text returned by the native API.
Native manual popovers put it in the top layer, and CSS anchor positioning tracks
the active underline with viewport flip fallbacks. The small feature CSS file
contains only those browser positioning rules; Tailwind provides all styling.
JSDOM tests model popover visibility, while positioning requires real Chrome.

## Declarative repair desk

The repair desk's visible uncontrolled form is the tool definition: lowercase
annotations and native controls remain written out in the feature component.
Agent-filled DOM values survive React activation renders and are read through
FormData. One pure validator handles human and agent submissions. Only successful
validation creates a local queue entry; the exact visible confirmation is
returned through synchronous SubmitEvent.respondWith after preventDefault.
The form omits toolautosubmit, keeping a review click in the normal flow.

Chrome 156 dispatches toolactivated/toolcancel on document.modelContext. The
adapter captures that target for subscription/cleanup and falls back to window
only for older trials. The hook filters unrelated tool names. There is no model
session or generic AI hook here. Removing the form unregisters the declarative
tool; component-local requests disappear on unmount and reload. No imperative
registration is needed for the annotated form.

## Imperative packing checklist

The feature registers three explicit tool contracts through its browser adapter.
The hook owns the local checklist and the commands shared by people and agents;
the component owns its form, checkboxes, and minimal status. A command-updated ref
keeps registered callbacks current even before a React render, while state drives
the visible list. Commands never mutate the existing snapshot or perform effects
inside a React state updater.

Registration uses one AbortController, rolls back partial failure, and aborts on
unmount. Every execute callback also checks registration lifetime and the native
invocation signal: modern Chrome unregistering does not cancel in-flight calls.
These actions finish synchronously, so cancellation does not undo completed work.
Input validation and tool contracts stay local to this slice; no model-session
hook or general tool framework is introduced. All item names render as text and
all returned user text has untrustedContentHint enabled.
