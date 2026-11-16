# Supported-Chrome smoke tests

Automated fixtures verify application behavior, but compatibility evidence must come from the production adapters in a real supported browser.

## 2026-07-16 — Phase 1

- URL: `http://127.0.0.1:5173/`
- Browser: Headless Chrome 150.0.0.0
- Operating system reported by the browser: macOS (`MacIntel`)
- Explicit flags or trials: none supplied to the browser run
- Language pair: German (`de`) to English (`en`)
- Prompt and summarizer language: English (`en`)

Initial capability states reported by the production adapters:

| API | Initial state | Result |
| --- | --- | --- |
| Translator | `downloadable` | Passed after user-triggered language-pack download; returned a non-empty English translation. |
| Language Detector | `available` | Passed; returned confidence-ranked Spanish, Catalan, and Galician candidates. |
| Summarizer | `downloadable` | Passed after user-triggered model download; returned three non-empty plain-text key points. |
| Prompt / `LanguageModel` | `downloadable` | Passed after model preparation; returned a non-empty English explanation. |

The initial Phase 1 visual verification confirmed that all four lessons and their labeled controls rendered with no Vite error overlay.

### Presentation navigation follow-up

The same browser environment was used after replacing the long page with tabs. Visual and interaction checks confirmed:

- four visible lesson tabs and exactly one mounted tab panel;
- Translator is selected on initial load;
- clicking Summarizer or Prompt replaces the lesson panel without changing the page's scroll position;
- the sticky tab bar remains available after scrolling within a lesson;
- no Vite error overlay appears.

## 2026-07-22 — Experimental lessons awaiting enabled Chrome access

Writer, Rewriter, and Proofreader were implemented against the current official
Chrome developer-trial contracts. Deterministic fixtures collectively cover
absent and in-progress capability states, user-triggered download progress,
session reuse and replacement, cancellation, output, errors, and cleanup.
Feature-specific tests also cover editable Writer output, immutable Rewriter
options, and structured Proofreader corrections.

A real enabled-Chrome smoke test remains intentionally pending. When suitable
trial or Early Preview Program access is available, record the Chrome version,
operating system, enabled flags or trial token, initial capability state, and a
non-empty or structured result for each production adapter here.

## 2026-11-14 — Practical Translator article reader

- URL: `http://127.0.0.1:5174/#playground/translator` (main app, not workshop).
- Browser: desktop Google Chrome; runtime user agent reports Chrome/156.0.0.0,
  Macintosh / MacIntel. The reduced UA OS string is not the actual OS version.
- Host OS: macOS 27.2, build 26B123 (`sw_vers`).
- Language pairs: German → English, French, and Spanish.
- No Chrome flags, trial enrollment, browser settings, or extensions were changed.
  Existing profile flags/trial enrollment were not audited. The local app's
  existing configuration hid WebMCP; automated tests separately verified its
  default-on and explicitly disabled states.
- Production adapters and native models were used throughout these checks.

### Observed outcomes

- Initial English availability was `downloadable`; an explicit Enable selection
  translation click prepared the model, showed download progress, and reached
  ready. Subsequent availability checks could report ready. French and Spanish
  also progressed from downloadable to ready on explicit article translation.
  Progress quickly reached 100%; this is not evidence of a cold installation,
  the full network transfer, or a particular model download size.
- A double-click selection and a mouse-drag excerpt produced temporary English
  text inline. The selected range remained highlighted after the output changed
  length. Escape restored the original German paragraph.
- Double-click followed immediately by Shift+Right adjustments produced a preview
  of the adjusted selection. A resize to 768 px preserved both the native
  selection and the preview; Escape restored the original afterward.
- A backward mouse drag produced a French inline preview and retained its
  highlighted selection. Escape restored German. A cross-paragraph drag showed
  “Select text within one paragraph.” without replacing article content.
- Whole-article actions returned non-empty title, introduction, and all five
  paragraphs in English, French, and Spanish. The original remained visible
  during preparation/inference, then the entire article changed. Revert restored
  German. Selecting text in the retained Spanish view left that view unchanged.
- Cancel during an active French article request visibly reported cancellation
  and retained the original article. One earlier cancellation attempt finished
  before the click; it is not counted as cancellation evidence.
- Changing target language reset the reader and required a new explicit action.
  The selector retained keyboard focus, and Enter while choosing a language did
  not start translation. Switching to Summarizer and back reset Translator to
  its original German article, English target, and disabled selection previews.
- Visual checks at 375×900, 768×1000, and the normal desktop viewport found
  readable wrapping and usable controls. These are responsive desktop Chrome
  checks, not evidence of mobile inference support. Temporary viewport overrides
  were reset.
- The Translator hides the large general playground heading and puts version
  details, code, and lifecycle explanation under its collapsed How it works
  section; other lessons keep their existing layout.

### Automated coverage and limits

Typecheck, all 111 tests, production build, and `git diff --check` passed after
implementation. The build retains the three baseline WebMCP pseudo-class warnings.
Deterministic fixtures cover absent/unavailable support, download and operation
errors, cancellation with late native promises, session reuse/replacement and
cleanup, debounce, exact offsets, repeated text, whitespace boundaries, atomic
article commits, and stale previews after clear/disable/language change/article
translation/unmount. Native UI checks do not independently prove every timing
permutation or network failure case.

No cloud service or prewritten translation supplied these outputs. Translation
quality was not certified: some native article outputs changed pronouns or used
awkward phrasing. The lesson keeps the original reversible and explains that
short excerpts can lose context. Other operating systems, cold-install downloads,
and assistive-technology screen-reader testing remain unverified.

## 2026-11-14 — Minimal reader and sentence context revision

This revision supersedes the earlier Translator presentation and preparation
workflow above. The separate documentation remains available, but the practical
reader has no browser-status panel, instructions, enable/disable controls, or
embedded teaching section. Its only persistent controls are EN/ES/FR and Translate;
Revert replaces Translate after a retained translation, and Cancel replaces it
while an article request is active. Pending work uses a native busy cursor and
screen-reader-only announcements. Errors remain conditional and visible.

Same desktop Chrome/156 environment and local URL as the earlier run; no browser
flags/settings changed. Verified from a fresh page load that double-clicking one
word starts preparation without an enable step and replaces its entire containing
sentence in English. The next German sentence stays untouched. Escape restores
the original. This also verifies native user activation from the selection gesture.
Sentence boundaries use `Intl.Segmenter` with German sentence granularity, including
all sentences touched by a multi-sentence selection within one paragraph.

Verified Translate → complete English article → Revert in real Chrome. During
verification, reusing one DOM button for both modes allowed a Revert click to
submit the newly restored form; distinct button identities now prevent this.
The final native Revert check retained German with the Translate button idle.
The compact layout was visually checked on desktop and at 375×900; the temporary
viewport override was reset. This is a responsive desktop test, not a mobile
inference claim. The model's language packs were already present; cold download
behavior was not retested.

Typecheck, all 113 tests, build, and diff checks pass. The existing WebMCP CSS
warnings remain. Tests cover immediate gesture-based preparation before debounce,
full-sentence bounds, selections touching multiple sentences, final sentences
without a full stop, silent invalid selections, busy state cleanup, stale results,
article atomicity/cancellation/retry, preparation reuse, focus, and idle Revert.
Native cursor appearance depends on the operating system. Other OSes and screen
readers remain unverified; the translation-quality limits above still apply.

## 2026-11-14 — Reuse and code-quality review

`DemoFrame` now provides presentation shared by the practical Translator reader
and the existing lesson wrapper. API calls, forms, result handling, and selection
behavior remain feature-local. The reuse boundary for later APIs and WebMCP is
recorded in architecture.md; this does not implement any additional API.

Canceled pointer gestures no longer start model preparation or revive an
abandoned preview through selectionchange. Regression tests cover cancellation
before preparation and rejection of a late result. Article Escape handling reads
current committed callbacks, and the selection controller updates its stable
cancel callback after commit rather than during render.

Typecheck, all 116 tests, build, and diff checks pass. The existing WebMCP CSS
warnings remain. This review used deterministic tests and did not repeat native
inference or extend the earlier browser compatibility evidence.

## 2026-11-15 — Language Detector community feed

- URL: `http://127.0.0.1:5174/#playground/language-detector`.
- Browser: desktop Chrome; runtime UA reports Chrome/156.0.0.0, Macintosh /
  MacIntel. Host OS: macOS 27.2, build 26B123 (`sw_vers`). The reduced UA OS
  string is not the actual OS version.
- Production Language Detector adapter and native model; no cloud fallback,
  trial changes, browser settings changes, or extension changes.
- No inference on initial render. Detect languages explicitly checks the sample
  posts; Post adds a component-local message and identifies that text. Leaving
  the demo or reloading discards local feed state.

### Native outcomes

Detect languages labeled the long German, Spanish, and French sample posts with
the corresponding language names. Their text remained unchanged. The short
address sample received Language uncertain. Opening its label showed competing
English (37.2%), Spanish (13.8%), and Catalan (12.7%) candidates in this run;
these values are observations, not deterministic expected output.

A locally submitted English message about a neighborhood book exchange appeared
as a new You / Local post card and received an English label. The composer
cleared after submission. Confidence details expanded through the native summary
control. No post was sent to a remote community service.

Visual checks at desktop, 375×900, and 768×1000 confirmed readable cards,
wrapping labels, and usable composer/actions. Temporary viewport overrides were
reset. These are desktop responsive checks, not mobile inference evidence.
The practical view has no browser-status or instructional panel. Registry
presentation metadata preserves the minimal Translator view and the current
lesson presentation for APIs not yet converted.

### Verification and limits

Typecheck, all 134 tests, production build, and diff checks pass. Existing WebMCP
CSS warnings remain. Fixtures cover initial non-preparation, sequential calls and
session reuse, independent labels, local publishing and composer focus, uncertainty,
residual/malformed candidates, cancellation by button/Escape, preservation of
completed labels and posts on error, retry, unavailable-browser local posting,
unmount cleanup, and late-result rejection. The registry presentation test covers
both practical views and an existing lesson.

Native inference completed quickly; cold downloads, network failure, and native
cancellation timing were not independently characterized in this run. The final
composer focus refinement is covered by component tests. The 80% named-label
threshold is an application policy, not a Chrome accuracy guarantee. Other OSes
and screen readers remain unverified. This check does not extend compatibility
claims for the other APIs.


## 2026-11-15 — Summarizer discussion catch-up

- URL: `http://127.0.0.1:5174/#playground/summarizer`.
- Production Summarizer adapter in desktop Chrome. Runtime UA reports
  Chrome/156.0.0.0, Macintosh / MacIntel. Host: macOS 27.2, build 26B123.
- English source, context, and output; short, plain-text key points.
- No flags, trials, extension settings, or browser settings were changed.
  Existing flag/trial configuration was not audited. Raw native availability
  values were not captured; creation and inference succeeded. The UI moved
  through Summarizing discussion and Summary ready.

### Observed native outcomes

The initial view showed eight original replies and no summary. Catch me up
produced three native key points above the unchanged discussion. In this run it
reported Saturday 2–4 PM in Room B, Sam's tools, Leo's stands, Nora's Thursday
sign-up sheet, the exclusion of electrical repairs, and the unresolved twelve-bike
capacity proposal. It omitted the unresolved entrance question; short output is
not a complete account or an accuracy guarantee.

Adding a local reply confirming the side entrance and offering a sewing machine
increased the thread count to nine, cleared the composer, kept focus there, and
left the old eight-reply summary visible with a one-new-reply marker. No refresh
started automatically. Starting another catch-up and pressing Escape returned
the action to Catch me up and retained the previous summary and stale marker.
A subsequent refresh began, but its completion was not observed.

### Verification and limits

Typecheck, all 146 tests, production build, and diff checks pass. The three
existing WebMCP CSS warnings remain. Deterministic tests cover source snapshots,
explicit inference, session reuse, stale markers, cancellation by button/Escape,
dismissal and focus restoration, reply-time invalidation, late results, empty
output, errors/retry, plain-text rendering, unsupported local posting, and cleanup.

Desktop layout was visually inspected. Browser automation then stalled while
attempting a 375×900 viewport override; reconnecting the original tab and opening
a fresh tab also timed out. Responsive checks at 375 px and 768 px, native
refresh completion, native dismiss/focus, and tab-switch cleanup remain pending.
The viewport override and reset could not be confirmed. No final screenshot was
saved. Cold downloads, network errors, other OSes, and screen readers were not
tested live. Fixture results do not establish these native-browser behaviors.

## 2026-11-15 — Prompt product comparison

- URL: `http://127.0.0.1:5174/#playground/prompt`.
- Production Prompt adapter, English text input/output, bundled fictional
  headphone facts. No cloud fallback or external product fetching.
- Desktop Chrome runtime UA: Chrome/156.0.0.0, Macintosh / MacIntel.
  Host OS: macOS 27.2, build 26B123. Native availability returned `available`
  with the adapter's expected text languages/modalities.
- No flags, trials, extensions, or browser settings were changed. Existing
  flag/trial configuration was not audited. Viewport overrides were reset.

### Native outcomes

The initial comparison remained readable without a model result. Selecting a
suggested question populated and focused the composer without starting inference.
Ask produced a native answer through the production clone/prompt path. The first
budget response correctly identified Harbor Plus at €129 with noise cancellation,
excluded Studio on price, and noted Mini has no cancellation. Two waterproofing
responses acknowledged that the supplied facts do not list water resistance.

A repeated budget response still chose Plus correctly but falsely said Studio
does not offer noise cancellation. Studio's visible card says Yes. This is an
observed model error, not evidence of reliable grounding. The source cards stay
visible; generated answers are labeled AI output and never alter product facts.

Escape and the Cancel button returned the request to the canceled state and
retained the previous answer. Dismiss removed output and focused the composer.
The question displayed with a completed answer stayed unchanged when a new draft
was selected. The base/fork workflow completed repeated native requests.

### Layout, verification, and limits

Desktop, 375×900, and 768×1000 layouts were visually checked. Source cards stack
below the desktop breakpoint; narrow composer buttons wrap and the focused input
has a visible ring. A full-page screenshot of the missing-specification answer
was saved outside the repository. These are desktop responsive checks, not mobile
inference evidence. A development reload interrupted an earlier request; final
checks ran against the completed code after reload.

Typecheck, all 157 tests, build, and diff checks pass. The three existing WebMCP
CSS warnings remain. Tests cover matching creation/availability options, shared
facts, no initial creation or suggestion-triggered inference, independent forks,
base reuse, question/result identity, button/Escape cancellation, dismissal,
late clone cleanup, unmount during inference, error/empty-output retry, safe text
rendering, downloadable/downloading states, unavailable reading, and blank input.
Navigation framing and documentation copying/open-demo checks also pass.

Cold downloads, native failures, tab-switch cleanup during live inference, other
OSes, and screen readers were not verified live. Base/fork destruction and late
results after cleanup are covered by deterministic tests. System instructions do
not guarantee factuality or prompt-injection resistance; no model-quality eval
or compatibility claim beyond this observed environment is implied.

## 2026-11-15 — Prompt image and streaming examples

The same Prompt route now presents the original product comparison, Image input,
and Streaming output with separate headings and dividers. All three use their
production adapters with independent lazy session ownership. No model is created
merely by mounting the page, choosing a suggestion, or selecting a local file.
These non-preparation properties are covered by deterministic tests.

### Environment and native outcomes

- Desktop Chrome runtime UA: Chrome/156.0.0.0, Macintosh / MacIntel. Host:
  macOS 27.2, build 26B123. English text input/instructions and output.
- Separate native availability probes for text+image and text-only returned
  `available`. No flags, trials, or extension settings were changed; the
  pre-existing trial/flag configuration was not audited.
- The extension file-chooser helper was blocked by its existing file-URL access
  setting. A native macOS picker selected a previously captured application
  screenshot instead; the extension setting was left unchanged.

Selecting the local JPEG displayed a preview and enabled Draft alt text. Native
image inference returned two sentences describing a comparison of three Harbor
headphones and the visible specification categories. It was non-empty and
matched the obvious subject of the screenshot. The file was passed directly to
the local native API; no application upload endpoint or remote fetching exists.
This is one screenshot-input observation, not a vision accuracy evaluation.

The study planner visibly published text while labeled Streaming, before the
full four-step plan completed. A first Stop attempt arrived after completion;
a second run stopped immediately after its first partial text. The UI retained
that text ("Here'") labeled Incomplete and returned to Build plan. Dismiss removed
it and focused the topic input. A fresh run subsequently completed. The native
model included Markdown markers despite the plain-text instruction; these are
rendered literally, without HTML/Markdown interpretation.

### Verification and limits

Typecheck, all 174 tests, build, and diff checks pass. The existing three WebMCP
CSS warnings remain. Focused tests cover matching modality checks/create options,
three independent examples, no initial creation, local previews, file type/size
validation, image-load failures, image replacement/removal and stale-result
rejection, retry, safe output text, incremental chunk order, stopped/incomplete
output, errors and empty streams, dismissal/focus, unmount cleanup, fork destruction,
and released stream-reader locks. Existing comparison, routing, and documentation
checks pass; the catalog permits additional exercises beyond the original three.

The new sections were visually checked at desktop, 375×900, and 768×1000.
Preview images fit, controls wrap, and streamed text remains readable. Temporary
viewport overrides were reset, and a final screenshot was saved outside the repo.
Native Escape timing for the new examples, image cancellation/replacement during
inference, cold downloads, unmount during native inference, other OSes, and screen
readers were not independently verified live. Deterministic tests cover their
relevant cancellation/cleanup paths. No broader compatibility claim is implied.


## 2026-11-15 — Prompt output spacing correction

Reproduced both reported gaps in desktop Chrome using the production Prompt
page. Before the layout fix, the viewport, body, and app shell were 997 px tall,
but document scrollHeight was 1529 px. The last absolutely positioned sr-only
status ended at 1529 px. Main had no positioned containing block, so hidden
statuses contributed to outer-document overflow beyond the fixed-height shell.
Positioning main relatively reduced document scrollHeight to 997 px while its
1594 px content remained scrollable inside main.

A native streamed plan completed after the fix. The rendered output had no
trailing whitespace, and the card bottom sat 21 px below the paragraph bottom
(20 px padding plus border). Interior whitespace and chunk-boundary spaces are
preserved; trimming happens only during rendering, never on the raw accumulator.
The same rendering correction applies to comparison and image answers.

At a 375×900 desktop viewport override, document scrollHeight remained 900 px
while main's content height was 3908 px. The override was reset and a desktop
screenshot saved outside the repo. This uses the same Chrome 156 / macOS 27.2
environment as the earlier Prompt verification; no flags/trials changed.

Typecheck, all 174 tests, build, and diff checks pass. Regression assertions feed
trailing newlines/spaces through image and streaming output, check their exact
rendered text, and retain the existing split-chunk spacing assertion. Existing
navigation and accessibility behavior tests pass. Three existing WebMCP CSS
warnings remain. Screen readers and other OSes were not rerun for this layout fix.

## 2026-11-15 — Writer event announcement editor

- URL: `http://127.0.0.1:5174/#playground/writer`.
- Production Writer adapter with casual/plain-text/medium options and English
  input, context, and output. Runtime UA: Chrome/156.0.0.0, Macintosh / MacIntel.
  Host OS: macOS 27.2, build 26B123 (same local environment as the Prompt checks).
- Native availability with those options returned `available`. Existing flags
  and trial configuration were not audited or changed. Writer stays labeled
  Experimental; this is not a general support or release-status claim.

### Native outcomes

Manual text was entered in Your announcement before Draft announcement ran.
The native suggestion included the fictional repair café, Saturday 21 November,
2–4 PM, Community Hall / Room B, free entry, bicycle/hand-sewing scope, provided
tools, and no registration. The existing manual text remained unchanged. Use
draft explicitly transferred the suggestion into the editor and focused it;
appending a personal sentence worked normally.

Escape canceled a subsequent generation and retained the edited announcement.
Another generation produced a suggestion; editing Details then cleared that
suggestion while retaining the user's announcement. The same mounted Writer
handled repeated requests. No content was published, persisted, or sent to an
application backend. This observed draft is not a model accuracy evaluation.

### Verification and limits

Typecheck, all 187 tests, build, and diff checks pass. Three existing WebMCP CSS
warnings remain. Tests cover matching availability/create options, no initial
creation, exact task/context submission, required event fields, explicit Use
draft and focus, editable output, manual edits during inference, Discard/focus,
regeneration and session reuse, button/Escape/fact-change cancellation, completed
suggestion invalidation, late/unmounted results, empty output, error/retry, safe
text rendering, unsupported manual editing, and destruction. Existing shared
session tests cover preparation joining and late-creation cleanup.

Desktop, 375×900, and 768×1000 views were visually checked. Fields and controls
remain usable, and the editor is readable at each width. Temporary viewport
overrides were reset; a desktop screenshot was saved outside the repository.
Cold downloads, native button-cancel timing, unmount during native inference,
other OSes, and screen readers were not independently tested live. Deterministic
fixtures do not establish those live-browser behaviors.


## 2026-11-15 — Rewriter message editor

- URL: `http://127.0.0.1:5174/#playground/rewriter`.
- Production Rewriter adapter, plain-text output and English input/context/output.
  Runtime UA: Chrome/156.0.0.0, Macintosh / MacIntel; host macOS 27.2, build
  26B123 (same local environment as the Writer checks).
- Native availability for More formal and Shorter returned `available`. No
  flags, trials, or extension settings were changed; existing configuration was
  not audited. The page remains labeled Experimental.

### Observed native behavior

A formal rewrite of the initial brief project-group message retained the notes
deadline, review date, 18:30 time, Room 3, and 12-seat limit. It appeared as a
separate suggestion while the source remained unchanged. Apply transferred it
into the editor and focused that field. Undo restored the exact original value,
confirmed by comparing the original and restored textarea values. Switching the
setting then selected Shorter. Escape canceled a native request without changing
the message, and the next rewrite completed normally.

For the earlier brief sample, the Shorter result grew from 272 to 294 characters.
This is an observed model limitation, not evidence of guaranteed compression.
The final bundled message adds natural verbosity so length changes have room to
be useful. After reloading the completed code, its native Shorter result reduced
474 characters to 362 and retained the key dates, time, location, seats, and the
instruction not to resend notes already submitted. Tone/length settings still
do not guarantee preserved meaning or a strict size limit.

### Verification and limits

Typecheck, all 205 tests, build, and diff checks pass. Three existing WebMCP CSS
warnings remain. Tests cover all four option mappings, selected-setting probes,
no initial or selection-triggered creation, exact source submission, separate
suggestions, Apply/focus, exact Undo, manual edits disabling Undo, Discard/focus,
cancellation by button/Escape/source/setting changes, completed candidate
invalidation, lazy session reuse/replacement, late creation after reset, cleanup,
error/empty-output retry, safe text rendering, and unsupported manual editing.
Writer's existing behavior tests also pass through the shared presentation panel.

Desktop, 375×900, and 768×1000 layouts were visually checked, including wrapping
controls and the separate output panel. The final longer sample was rechecked
at desktop width after reload. Viewport overrides were reset and a screenshot
saved outside the repo. No message was sent, persisted, or published.

More casual/Longer inference, native source-edit races, button-cancel timing,
manual-edit Undo invalidation, cold downloads, unmount during native inference,
other OSes, and screen readers were not independently exercised live. Relevant
option/cancellation/cleanup paths are covered by deterministic tests. Native
outcomes here do not imply broader compatibility or model-quality guarantees.

## 2026-11-15 — Proofreader inline café review

- URL: `http://127.0.0.1:5174/#playground/proofreader`.
- Production Proofreader adapter with English expected input. Runtime UA:
  Chrome/156.0.0.0, Macintosh / MacIntel. Host OS: macOS 27.2, build 26B123.
- Native availability returned `available`. Native popovers and CSS position-area
  support were present. Existing flags/trials were not audited or changed.
  The page remains labeled Experimental.

### Native outcomes

Check writing returned seven suggestions for the fictional café review. The
rendered source retained its spelling and punctuation, including every mistake;
there was no corrected alternative or Apply/Fix action. The returned suggestions
included received, definitely, didn't, recommend, and agreement/variant changes.
Suggestions such as cosy/cozy reflect the native model's preferences and are not
proof that every marked phrase is objectively incorrect.

Moving the mouse onto recieved opened the replacement box with received.
Moving into that box kept it visible. Tab moved focus onto the first suggestion
and showed its replacement; Escape dismissed the box. Clicking/tapping didnt
and recomend also opened the respective replacements without changing the source.
At 375×900, the box for the right-side didnt marker flipped inline and measured
left 46.5 px / right 302.5 px, staying within the 375 px viewport. The box also
remained visible and positioned correctly at 768×1000 and desktop widths.
Temporary viewport overrides were reset.

Edit review closed annotations and focused the textarea. Comparing its value
with the annotated source confirmed exact restoration. Escape canceled another
native check, retaining the editor; checking again completed with seven
suggestions. The final desktop screenshot includes an underline and its hover box
and is stored outside the repository. No review was submitted or persisted.

### Automated verification and limitations

Typecheck, all 222 tests, build, and diff checks pass. Three existing WebMCP CSS
warnings remain. Tests cover matching native options, explicit preparation and
download progress, no inference on load/edit, snapshot ownership, reuse/destruction,
hover/focus/click and Escape, pointer travel into the hover box, editing after
checking, cancellation/late results, unmount, no-suggestion success, errors/retry,
unsupported editing, exact source preservation, insertion/deletion markers,
overlap grouping, invalid ranges, repeated/Unicode source offsets, and safe text
rendering. JSDOM models only popover visibility; native placement is established
by the desktop Chrome checks above, not the fixture.

Native insertion/deletion/overlap output, invalid ranges, input-change races,
button cancellation, cold downloads, unmount during inference, other OSes, and
screen readers were not independently exercised live. The browser log included
extension-related warnings and message-channel errors; these did not interrupt
the observed flow. No extension settings were changed. The main UI uses only
returned replacements, without invented categories or explanations.

## Declarative repair desk — 2026-11-15

### Environment

- macOS 27.2 (26B123), desktop Chrome reporting 156.0.0.0.
- Local Vite server at 127.0.0.1:5175 with a process-only
  `VITE_WEBMCP=true` override. No environment files were changed.
- Native `document.modelContext`, its event methods, and
  `SubmitEvent.prototype.respondWith` were present. Existing browser flags and
  trials were not audited or changed; the lesson remains Experimental.
- Used Chrome DevTools → Application → WebMCP's native Run Tool interface.
  The browser connection did not expose a direct WebMCP tool caller.

### Native outcomes

Available Tools discovered `addRepairRequest` from the annotated form. Its Run
Tool editor exposed name, item, and details parameters. Calling it with Ada,
bicycle, and “The rear tire is flat.” filled the actual controls and displayed
the assistant-review notice. The queue stayed empty while DevTools showed In
Progress. Clicking Add request created R-001, labeled Assistant-assisted, and
displayed the submitted details and confirmation. DevTools changed to Completed.

A second native invocation filled Sam, clothing, and a loose-button description.
Clear form emptied the fields, returned Item to Bicycle, and changed the pending
native call to Canceled. R-001 remained the only request. A subsequent ordinary
human submission added R-002 for Grace, labeled Added by you, without an agent
call. The form did not navigate, contact a service, or persist requests.

At 375×900 and 768×1000, screenshots showed readable fields, controls, status,
and queue layout. Document scroll width matched viewport width at both sizes.
The temporary viewport override was reset, DevTools closed, and a desktop
screenshot saved outside the repository. Browser logs inspected after the flow
contained extension warnings, with no application error in that captured log.

### Automated verification and limitations

Typecheck, all 222 tests, production build, and diff checks passed. Three existing
WebMCP CSS warnings remain. Deterministic tests cover current/legacy event targets,
listener cleanup and tool-name filtering, uncontrolled agent-filled values,
human submission without WebMCP, same visible/returned confirmation, validation
and rejected responses, cancellation/reset, retained queue entries, distinct ids,
and safe text rendering.

Although DevTools recorded Completed, its Output pane remained blank during this
run. Exact native output delivery is therefore pending independent verification;
the fixture establishes the respondWith promise contents only. The native schema's
constraints/enum, invalid native calls, removal from Available Tools on tab switch,
keyboard-only navigation, screen readers, other browsers, and other OSes were not
independently checked live. No inference or model-download claim applies to WebMCP.

## Imperative packing checklist — 2026-11-16

### Environment and human workflow

Desktop Chrome 156.0.8078.80 (arm64), macOS 27.2 (26B123), using the available
automated Chrome profile. Local Vite ran at 127.0.0.1:5175 with a process-only
VITE_WEBMCP=true override; no environment file, browser flag, permission, or trial
configuration was changed. Native inspection reported
`typeof document.modelContext?.registerTool === 'undefined'`. The page correctly
showed the unsupported assistant-tools message while keeping the checklist usable.

Adding Sunglasses created one unchecked entry and changed the count from 1 of 3
to 1 of 4 packed. Clicking its checkbox and pressing Space toggled it in both
directions; another Space left it checked with 2 of 4 packed. Adding
“ sunglasses ” returned an already-on-list notice and kept four items. The editor
cleared after a successful addition. These checks used the actual interface and
production adapter, without fabricated tool invocation.

DevTools responsive mode at 375×900 showed readable controls and list rows with
the Add item button wrapping below the input. At 768×1000, native inspection
reported both innerWidth and document scrollWidth as 768. Temporary device
emulation was disabled and DevTools closed afterward. A desktop screenshot was
saved outside the repository. The console's sole observed error was a missing
favicon.ico (404), alongside normal Vite/React development messages.

### Automated results and remaining acceptance

Typecheck, 233 tests, production build, and diff checks passed. Three existing
WebMCP CSS warnings remain. Deterministic tools cover three explicit schemas,
read-only/untrusted annotations, fresh state before a render, human/agent
synchronization, duplicate additions, idempotent packed-state updates, invalid
objects/fields/types/ids/lengths, list capacity, canceled calls, partial
registration rollback, unmount/late creation, StrictMode, keyboard checkboxes,
unsupported editing, and rendering submitted text safely.

Native registration, discovery, returned output, schema rejection, cancellation,
and removal on tab switch remain pending in a WebMCP-enabled browser. Fixture
success is not evidence of native execution support. Screen readers and other
operating systems were not tested. Actions are immediate local changes; there is
no long-running execution or inference/download workflow to exercise.
