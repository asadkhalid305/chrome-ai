# Chrome AI API Scope

Last reviewed: 2026-07-22.

Chrome built-in AI availability changes across browser versions, operating systems, hardware, language combinations, policies, and experimental programs. Treat this document as a curriculum boundary, not as a permanent compatibility matrix.

Before implementation or compatibility changes, verify the current official documentation at:

- https://developer.chrome.com/docs/ai/built-in
- https://developer.chrome.com/docs/ai/built-in-apis
- https://developer.chrome.com/docs/ai/built-in-ai-dos-donts
- https://developer.chrome.com/docs/ai/translator-api
- https://developer.chrome.com/docs/ai/language-detection
- https://developer.chrome.com/docs/ai/summarizer-api
- https://developer.chrome.com/docs/ai/writer-api
- https://developer.chrome.com/docs/ai/rewriter-api
- https://developer.chrome.com/docs/ai/prompt-api
- https://developer.chrome.com/docs/ai/proofreader-api
- https://developer.chrome.com/docs/ai/webmcp
- https://developer.chrome.com/docs/ai/webmcp/declarative-api
- https://developer.chrome.com/docs/ai/webmcp/imperative-api
- https://developer.chrome.com/docs/devtools/application/webmcp
- https://developer.chrome.com/blog/new-in-devtools-149
- https://developer.chrome.com/docs/ai/join-epp

## Publicly documented curriculum

Status labels below are a reviewed snapshot, not permanent compatibility claims. Recheck the official catalog and the individual API page before implementing a lesson.

| API | Reviewed status | Curriculum role | Initial example |
| --- | --- | --- | --- |
| Translator | Stable from Chrome 138 | First task-specific expert-model API | German article: temporary selection preview and reversible whole-article translation |
| Language Detector | Stable from Chrome 138 | Ranked detection results and API composition | Label posts in a local multilingual community feed |
| Summarizer | Stable from Chrome 138 | Task options, longer input, and model preparation | Catch up on a local discussion while preserving the source replies |
| Prompt / `LanguageModel` | Web: stable from Chrome 148; extensions: stable from Chrome 138 | General model, multimodal input, sessions, and structured output | Ask questions grounded in a fictional product comparison |
| Prompt sampling parameters | Origin-trial capability on the web | Explain experimental model controls without making output deterministic | Compare supported sampling settings |
| Writer | Developer trial | Generate a new editable draft from an idea and context | Editable event announcements from supplied facts |
| Rewriter | Developer trial | Transform existing text by tone or length | Review message tone/length suggestions with Apply and Undo |
| Proofreader | Developer trial | Corrections as character ranges in the submitted text | Inspect underlined suggestions in a local café review |
| WebMCP Declarative | Origin trial from Chrome 149 | Expose semantic HTML forms as tools for browser agents | Prepare and review a local repair request through a visible form |
| WebMCP Imperative | Origin trial from Chrome 149 | Register schema-driven JavaScript tools for browser agents | Read and update a local weekend packing checklist |

Chrome's Proofreader implementation returns correction ranges and replacements only. The official API page records the explainer's `includeCorrectionTypes` and `includeCorrectionExplanation` options as unsupported, so a correction carries no category or explanation today (checked 2026-07-28). The documentation records this limitation; the hover box shows the returned replacement without inventing an explanation.

WebMCP is part of the wider Chrome AI and agentic-web curriculum, but it is not a built-in model API. Keep its adapters, security guidance, and lessons separate from `Translator`, `LanguageModel`, and the other on-device inference APIs.

See `docs/webmcp-environment.md` for the operational setup this scope requires: local Chrome flags, the origin isolation and `tools` permissions policy requirements, the origin-trial token path for the deployed environment, and the supported verification tool.

## Early-preview watchlist

Chrome's Early Preview Program provides access to in-progress, unreleased APIs and early-stage ideas. Public Chrome documentation does not currently name additional teachable APIs beyond the catalog above.

- Recheck the official built-in API catalog, WebMCP documentation, Chrome AI release posts, and EPP page during every scope review.
- Add a proposed API as soon as an official public explainer or documentation page provides enough detail to describe its purpose, status, and runnable boundary.
- Never publish private EPP material or infer an API contract from an announcement alone.
- Keep exploratory lessons isolated because Chrome explicitly notes that experimental APIs may change or may never ship.

## Product boundaries

- No cloud fallback or polyfill in the core curriculum.
- No API keys or remote model requests.
- No automatic model download on initial page load.
- No claim of mobile support without a verified official source and real-device test.
- No silent fallback from one API to another in a core lesson. Learners should see which API is running.
- Experimental APIs must remain clearly labeled and isolated from stable examples.
- WebMCP tools must keep human-visible state synchronized with tool execution and must teach permissions, origin isolation, validation, and user control.

## TypeScript boundary

Prefer the current official or Chrome-recommended DOM typings when the React project is scaffolded. Do not hand-maintain a large duplicate browser declaration file if an authoritative type package covers the required API surface.

If the browser typings lag an experimental API, add the smallest local declaration beside that API adapter and explain why it exists.

## Translator practical lesson (reviewed 2026-11-14)

Verified the [official Translator guide](https://developer.chrome.com/docs/ai/translator-api):
check availability for the exact language pair, create after user activation,
monitor preparation, and reuse the session for sequential translate calls. The
reader fixes German as source and offers English, Spanish, and French targets;
runtime pair availability remains authoritative. This review applies to
Translator only and does not refresh the other APIs' compatibility claims.

## Language Detector practical lesson (reviewed 2026-11-15)

Checked the [official Language Detector guide](https://developer.chrome.com/docs/ai/language-detection).
Keep availability, user-activated creation, download monitoring, `detect` ranked
results, abort, and destruction visible in the adapter/hook boundary. The feed
uses the default detector without language hints and does not invoke Translator.
The model cannot identify every language or guarantee accuracy for short input.
The confidence threshold used for feed labels is an application choice, not a
Chrome requirement or accuracy claim. This review does not update other APIs.

## Summarizer practical lesson (reviewed 2026-11-15)

Checked the [official Summarizer guide](https://developer.chrome.com/docs/ai/summarizer-api).
The discussion example retains key-points / plain-text / short options and
explicitly declares English input, context, and output. Creation follows a user
action; `summarize(text, { context, signal })` processes a plain-text discussion
snapshot. Options remain fixed for the session, which is reused and destroyed
on cleanup. This example does not stream, parse HTML/Markdown, or use a cloud
fallback. Context improves framing but does not certify the generated summary.


## Prompt practical lesson (reviewed 2026-11-15)

Rechecked the [official Prompt guide](https://developer.chrome.com/docs/ai/prompt-api).
Availability and creation use matching English text modality options. Creation
is user-activated and seeds a system message with bundled comparison facts.
`clone({ signal })` preserves this base context for each independent question;
`prompt(question, { signal })` runs on the fork. Each fork is destroyed after
use; the shared lifecycle owns the base and abort signal. No sampling trial,
retrieval service, browser search, remote inference, or structured-output parser
is added. Supplied context does not guarantee factual answers or prompt-injection
resistance. Existing status claims for other APIs are unchanged.


### Prompt image/streaming extension (reviewed 2026-11-15)

The same official Prompt guide documents image Blob/File messages and streamed
text via `promptStreaming()`. Image availability and creation declare text plus
image input; the other examples remain text-only. Creation stays user-activated.
Streaming appends returned text chunks; Stop passes abort through to the native
operation, and partial results are explicitly incomplete. This extends Prompt
only, with no additional modality/trial changes for other APIs. Native capability
checks remain authoritative; text availability does not imply image availability.


## Writer practical lesson (reviewed 2026-11-15)

Checked the [official Writer guide](https://developer.chrome.com/docs/ai/writer-api).
Writer remains experimental/developer trial in the guide; runtime availability
is authoritative. The localhost guidance currently names `chrome://flags/#writer-api`.
No flags or trial registration are changed by this implementation. Availability
and creation share casual/plain-text/medium and English input/context/output
options. `write(task, { context, signal })` receives supplied event facts, omitting
an empty context rather than sending an empty string. One session is reused and
destroyed on cleanup. There is no automatic inference, streaming, publication,
persistence, or remote fallback. Use draft explicitly transfers a suggestion
into a user-owned editor; model instructions cannot guarantee factual accuracy.


## Rewriter practical lesson (reviewed 2026-11-15)

Rechecked the [official Rewriter guide](https://developer.chrome.com/docs/ai/rewriter-api).
The guide labels the API experimental/developer trial and currently names
`chrome://flags/#rewriter-api` for localhost. No browser configuration changes or
trial registration are part of this implementation. Availability and creation
share the selected immutable tone/length options plus plain-text and English
input/context/output. A setting change resets the lifecycle, destroys the old
session, and rechecks availability. `rewrite(input, { context, signal })` runs
only after a user action. Apply/Undo are local editor operations; a fluent result
can still lose meaning or facts. No streaming, sending, remote fallback, or
persistence is introduced.


## Proofreader practical lesson (reviewed 2026-11-15)

Rechecked the [official Proofreader guide](https://developer.chrome.com/docs/ai/proofreader-api).
The API remains experimental/developer trial in the guide; localhost setup
currently names `chrome://flags/#proofreader-api`. Browser configuration and
trial registration are outside this implementation. Availability/create retain
English expected input and native monitoring. `proofread(input, { signal })`
returns correction ranges in the submitted input; the example does not use
`correctedInput` to replace or preview a rewritten review. The guide still marks
correction types/explanations as unsupported. Underlines and hover boxes are
inspection only, with no model, network, or persistent-storage fallback.

## Declarative repair desk (reviewed 2026-11-15)

Rechecked the [official declarative guide](https://developer.chrome.com/docs/ai/webmcp/declarative-api).
Forms register through toolname/tooldescription and native field annotations.
This example omits toolautosubmit; tool invocation pre-fills the visible form
for review. SubmitEvent.agentInvoked and respondWith return validation or a
local queue confirmation after preventDefault. Chrome 156+ uses
`document.modelContext` for toolactivated/toolcancel; window listeners are retained
only as an older-trial fallback. Removing the form unregisters the tool.
Existing app flags, browser permissions, and deployment headers are preserved.
No inference session, remote service, trial registration, or publication is added.

## Imperative packing checklist (reviewed 2026-11-16)

Rechecked the [official imperative guide](https://developer.chrome.com/docs/ai/webmcp/imperative-api).
Keep registerTool with an AbortSignal, explicit schemas, and execute callbacks
visible in this slice. Native invocation cancellation is supplied as execute's
second argument, `{ signal }`. Modern unregistering does not cancel in-flight
executions, so retained callbacks also guard their feature lifetime. readOnlyHint
marks the list operation, while all three tools use untrustedContentHint because
results include user-supplied item names. No cross-origin exposure or additional
browser permissions are requested. App visibility and deployment setup stay as-is.
