import type {
  DemoId,
  DocumentationSectionId,
} from '../app/navigation'

export interface SourceLink {
  label: string
  url: string
}

export interface ExerciseField {
  label: string
  value: string
}

export interface Exercise {
  title: string
  goal: string
  fields: ExerciseField[]
  setup?: string
  observe: string
  expected?: string
}

export interface ApiGuide {
  id: DocumentationSectionId
  label: string
  eyebrow: string
  title: string
  summary: string
  status: 'Stable' | 'Developer trial' | 'Origin trial'
  statusDetail: string
  prerequisites: string[]
  goodFor: string[]
  avoidFor: string[]
  playground: string
  workflow?: { title: string; steps: string[] }
  observe: string[]
  limitations: string[]
  lifecycle: string
  demoId?: DemoId
  exercises: Exercise[]
  sources: SourceLink[]
  reviewedOn: string
}

export interface ArticleSection {
  heading: string
  paragraphs?: string[]
  bullets?: string[]
}

export interface DocumentationArticle {
  id: DocumentationSectionId
  label: string
  eyebrow: string
  title: string
  summary: string
  sections: ArticleSection[]
  sources?: SourceLink[]
}

export interface DocumentationNavGroup {
  label: string
  items: Array<{ id: DocumentationSectionId; label: string }>
}

const builtInOverview: SourceLink = {
  label: 'Chrome built-in AI API overview',
  url: 'https://developer.chrome.com/docs/ai/built-in-apis',
}

const builtInStart: SourceLink = {
  label: 'Get started with built-in AI',
  url: 'https://developer.chrome.com/docs/ai/get-started',
}

const builtInDosAndDonts: SourceLink = {
  label: 'Built-in AI do and don’t',
  url: 'https://developer.chrome.com/docs/ai/built-in-ai-dos-donts',
}

const webmcpOverview: SourceLink = {
  label: 'WebMCP overview',
  url: 'https://developer.chrome.com/docs/ai/webmcp',
}

const webmcpDevtools: SourceLink = {
  label: 'Debug WebMCP tools in Chrome DevTools',
  url: 'https://developer.chrome.com/docs/devtools/application/webmcp',
}

const webmcpDevtools149: SourceLink = {
  label: 'What’s new in DevTools 149',
  url: 'https://developer.chrome.com/blog/new-in-devtools-149',
}

const webmcpBestPractices: SourceLink = {
  label: 'WebMCP best practices',
  url: 'https://developer.chrome.com/docs/ai/webmcp/best-practices',
}

const webmcpSecurity: SourceLink = {
  label: 'WebMCP tool security',
  url: 'https://developer.chrome.com/docs/ai/webmcp/secure-tools',
}

export const documentationNavGroups: DocumentationNavGroup[] = [
  {
    label: 'Start here',
    items: [
      { id: 'overview', label: 'Overview' },
      { id: 'requirements', label: 'Browser requirements' },
      { id: 'choosing-an-api', label: 'Choosing an API' },
    ],
  },
  {
    label: 'Built-in AI',
    items: [
      { id: 'translator', label: 'Translator' },
      { id: 'language-detector', label: 'Language Detector' },
      { id: 'summarizer', label: 'Summarizer' },
      { id: 'prompt', label: 'Prompt' },
      { id: 'writer', label: 'Writer' },
      { id: 'rewriter', label: 'Rewriter' },
      { id: 'proofreader', label: 'Proofreader' },
    ],
  },
  {
    label: 'WebMCP',
    items: [
      { id: 'webmcp', label: 'WebMCP overview' },
      { id: 'webmcp-declarative', label: 'Declarative API' },
      { id: 'webmcp-imperative', label: 'Imperative API' },
    ],
  },
  {
    label: 'Reference',
    items: [
      { id: 'sources', label: 'Sources' },
      { id: 'terminology', label: 'Terminology' },
    ],
  },
]

export const documentationArticles: DocumentationArticle[] = [
  {
    id: 'overview',
    label: 'Overview',
    eyebrow: 'Documentation',
    title: 'Build useful AI experiences directly in Chrome',
    summary:
      'Learn where browser-supplied models fit, how their lifecycle differs from a cloud API, and how to explore each native surface in this playground.',
    sections: [
      {
        heading: 'A third place to run AI',
        paragraphs: [
          'Frontend applications can call a hosted provider, bundle or download their own model, or use capabilities supplied by the browser. Chrome built-in AI belongs to the third category: your code calls a browser API and Chrome manages the supporting model.',
          'That changes the architecture, but it does not remove product responsibility. A browser model is still generative, its output remains untrusted, and availability depends on the user’s browser, device, policy, language pair, and model state.',
        ],
      },
      {
        heading: 'What this playground teaches',
        bullets: [
          'Task APIs for translation, detection, summarization, writing, rewriting, and proofreading.',
          'The general Prompt API and its explicit session lifecycle.',
          'Capability checks, model downloads, cancellation, cleanup, and unsupported states.',
          'WebMCP as a separate agentic-web track that exposes website actions as tools.',
        ],
      },
      {
        heading: 'A local-first boundary',
        paragraphs: [
          'Every runnable built-in AI example calls Chrome directly. There is no backend, API key, cloud-model fallback, authentication, database, or analytics layer.',
          'Use the exercises to compare what each focused API makes easy, where a small local model struggles, and which production concerns the minimal lesson deliberately leaves visible.',
        ],
      },
    ],
    sources: [builtInOverview, builtInStart, builtInDosAndDonts],
  },
  {
    id: 'requirements',
    label: 'Browser requirements',
    eyebrow: 'Start here',
    title: 'Check the environment before judging an API',
    summary:
      'Support is capability-based. Chrome version alone does not guarantee that a model is already available or that an experimental API is enabled.',
    sections: [
      {
        heading: 'Stable task APIs',
        bullets: [
          'Translator, Language Detector, and Summarizer are stable from Chrome 138 on supported desktop environments.',
          'The Prompt API is stable on the web from Chrome 148 and in Chrome extensions from Chrome 138.',
          'Translator and Language Detector use expert models for their focused tasks; the other generative APIs use Chrome’s built-in foundation model.',
        ],
      },
      {
        heading: 'Model readiness',
        paragraphs: [
          'Each lesson checks availability before creating a session. A model can be ready, downloadable, downloading, or unavailable. The first user-triggered run may therefore begin a download rather than return an immediate result.',
          'Keep enough free storage, stay on a supported desktop operating system, and do not treat mobile support as implied.',
        ],
      },
      {
        heading: 'Experimental surfaces',
        bullets: [
          'Writer, Rewriter, and Proofreader remain trial APIs and require their documented local flags.',
          'WebMCP local testing requires its WebMCP flag; its DevTools panel currently requires the separate DevTools support flag.',
          'Experimental contracts and availability can change. Every guide shows the date its claims were reviewed.',
        ],
      },
    ],
    sources: [builtInOverview, builtInStart, webmcpOverview, webmcpDevtools149],
  },
  {
    id: 'choosing-an-api',
    label: 'Choosing an API',
    eyebrow: 'Start here',
    title: 'Start with the user’s task, not the model',
    summary:
      'Choose the narrowest native API that expresses the job. Task APIs make intent and options clearer; Prompt is the flexible fallback.',
    sections: [
      {
        heading: 'Use a task API when the job has a name',
        bullets: [
          'Translate known languages with Translator.',
          'Identify unknown input language with Language Detector.',
          'Condense longer content with Summarizer.',
          'Draft new content with Writer and transform existing content with Rewriter.',
          'Return corrections, categories, and explanations with Proofreader.',
        ],
      },
      {
        heading: 'Use Prompt for an open-ended language task',
        paragraphs: [
          'Prompt exposes Chrome’s general foundation model and conversational session. It is useful when the task does not fit a focused API, but your instructions and output handling must define more of the contract.',
        ],
      },
      {
        heading: 'Use WebMCP for actions, not generation',
        paragraphs: [
          'WebMCP does not generate or transform text. It describes website actions so browser agents can discover and call them reliably while the human-visible interface remains the source of truth.',
        ],
      },
    ],
    sources: [builtInOverview, webmcpOverview],
  },
  {
    id: 'sources',
    label: 'Sources',
    eyebrow: 'Reference',
    title: 'Official sources used by this guide',
    summary:
      'Compatibility and trial status change. Follow the linked Chrome documentation for the current contract and treat the in-app status as a reviewed snapshot.',
    sections: [
      {
        heading: 'Source policy',
        paragraphs: [
          'Factual API claims in this guide come from Chrome for Developers. Each API page links to its own primary source and records a review date.',
          'The exercises are original teaching material designed around this repository’s current controls. Their expected observations describe workflow signals, not guaranteed model wording.',
        ],
      },
      {
        heading: 'Recheck before shipping',
        bullets: [
          'API status and supported Chrome versions.',
          'Desktop operating-system, hardware, storage, and language constraints.',
          'Local flags, origin-trial dates, and deployed-origin requirements.',
          'WebMCP permissions, isolation, security, and DevTools behaviour.',
        ],
      },
    ],
    sources: [
      builtInOverview,
      builtInStart,
      builtInDosAndDonts,
      webmcpOverview,
      webmcpDevtools,
      webmcpDevtools149,
      webmcpBestPractices,
      webmcpSecurity,
    ],
  },
  {
    id: 'terminology',
    label: 'Terminology',
    eyebrow: 'Reference',
    title: 'Terms used throughout the playground',
    summary:
      'A compact vocabulary for browser models, sessions, capability states, and website tools.',
    sections: [
      {
        heading: 'Built-in AI',
        bullets: [
          'Capability: a browser feature and model state reported at runtime.',
          'Expert model: a model specialized for a focused task such as translation or language detection.',
          'Foundation model: Chrome’s general-purpose on-device language model.',
          'Session: an owned native object used for one task configuration or conversation.',
          'Structured output: output constrained against a schema, not merely text that resembles JSON.',
        ],
      },
      {
        heading: 'WebMCP',
        bullets: [
          'Tool: a named website capability with a description and typed inputs.',
          'Declarative tool: a semantic HTML form exposed through WebMCP annotations.',
          'Imperative tool: JavaScript registered through document.modelContext with a JSON Schema and execute function.',
          'Invocation: one tool call with a status, exact input, and returned output or error.',
          'Progressive enhancement: the human interface keeps working even when WebMCP is unavailable.',
        ],
      },
    ],
    sources: [builtInOverview, webmcpOverview, webmcpDevtools],
  },
]

export const apiGuides: ApiGuide[] = [
  {
    id: 'translator',
    label: 'Translator',
    eyebrow: 'Built-in AI · API 1',
    title: 'Translator',
    summary:
      'Translate dynamic or user-written text with a language-pair-specific expert model supplied by Chrome.',
    status: 'Stable',
    statusDetail: 'Stable from Chrome 138 on supported desktop environments.',
    prerequisites: [
      'The sample article is German. Choose English, Spanish, or French as the target.',
      'Expect a model download the first time a language pair is used.',
      'Use feature detection; the API is not available on mobile.',
    ],
    goodFor: [
      'On-demand translation of messages, comments, and short-lived content.',
      'Keeping ephemeral text on the device before it reaches another workflow.',
    ],
    avoidFor: [
      'Certified or legally binding translations.',
      'Silently translating text without showing the chosen language direction.',
    ],
    playground:
      'Read an original fictional Berlin article. Select text within one body paragraph for a temporary full-sentence preview. The selection gesture prepares the model. Translate retains the whole article until Revert.',
    observe: [
      'A language-pair change creates a different capability check.',
      'Selections expand to every complete sentence they touch, then translate after a 400 ms pause. Deselect or press Escape to restore German.',
      'Translate publishes a complete article and pauses previews until Revert.',
      'Output is displayed as untrusted plain text.',
    ],
    limitations: [
      'Quality varies by language pair and phrasing; full-sentence context improves the input without guaranteeing accuracy.',
      'Selection previews stay within one body paragraph. Preparation starts on pointer release or keyboard selection; model downloads can delay the first preview.',
      'A supported browser may still report a particular pair as unavailable.',
    ],
    lifecycle:
      'Own the translator near the feature, cancel unwanted work, and destroy it when the pair changes or the view unmounts.',
    demoId: 'translator',
    exercises: [
      {
        title: 'Preview a passage',
        goal: 'Translate selected text without losing the original article.',
        setup:
          'Choose EN and select a word in the article.',
        fields: [],
        observe:
          'The complete containing sentence changes, including its punctuation. A busy cursor indicates work. Clear the selection or press Escape to restore German.',
      },
      {
        title: 'Keep the whole translation',
        goal: 'Compare temporary previews with an explicit article transformation.',
        setup:
          'Choose Translate, then wait for all blocks to complete.',
        fields: [],
        observe:
          'The title, introduction, and all five paragraphs change together. Previews pause. Revert restores the complete original.',
      },
      {
        title: 'Change the language pair',
        goal: 'Observe preparation, cancellation, and session replacement.',
        setup: 'Choose FR or ES after using EN.',
        fields: [],
        observe:
          'German returns immediately. The previous session is destroyed, support is checked again, and the next selection or Translate action prepares the new pair. Cross-paragraph selections are ignored.',
      },
    ],
    sources: [
      {
        label: 'Translator API',
        url: 'https://developer.chrome.com/docs/ai/translator-api',
      },
    ],
    reviewedOn: '2026-11-14',
  },
  {
    id: 'language-detector',
    label: 'Language Detector',
    eyebrow: 'Built-in AI · API 2',
    title: 'Language Detector',
    summary:
      'Return ranked language candidates and confidence scores before deciding how to handle unknown text.',
    status: 'Stable',
    statusDetail: 'Stable from Chrome 138 on supported desktop environments.',
    prerequisites: [
      'Use more than a single word when you need stronger confidence.',
      'Treat results as ranked evidence rather than an absolute label.',
    ],
    goodFor: [
      'Choosing a source language before translation.',
      'Labelling content so downstream experiences can adapt.',
    ],
    avoidFor: [
      'Making high-impact identity or nationality assumptions.',
      'Treating low-confidence short text as certain.',
    ],
    playground:
      'The Local board labels fictional community posts through one reusable detector. Detect languages checks unlabeled posts; Post adds a local message and checks it. Each label opens the top three confidence-ranked candidates.',
    observe: [
      'Long, coherent sentences usually produce a clearer first candidate.',
      'Short, name-like input is where confidence genuinely spreads; the API labels the whole text, so mixed-language input still resolves to whichever language dominates.',
      'A successful request may still be uncertain. The example requires 80% confidence for a named label; this is an application policy, not a Chrome accuracy guarantee.',
    ],
    limitations: [
      'Names, abbreviations, and shared vocabulary are inherently ambiguous.',
      'The API identifies language; it does not translate or explain the text.',
      'Posts stay in component memory. Nothing is sent to a community service, and reloading resets the feed.',
    ],
    lifecycle:
      'Reuse the detector for repeated checks, abort active work on cancel, and destroy it during cleanup.',
    demoId: 'language-detector',
    exercises: [
      {
        title: 'Label the neighborhood feed',
        goal: 'See language detection inside a product interaction.',
        setup: 'Choose Detect languages on the Local board.',
        fields: [],
        observe:
          'Original posts remain unchanged. Open a language label to inspect its confidence and alternatives. The short address can remain uncertain.',
      },
      {
        title: 'Add a local post',
        goal: 'Classify user-written text without sending it to a server.',
        setup: 'Enter this text in New post, then choose Post.',
        fields: [
          {
            label: 'New post',
            value:
              'La aplicación puede detectar el idioma antes de elegir un traductor.',
          },
        ],
        observe:
          'The post appears locally and receives its own label. Spanish should lead, but review the reported confidence.',
      },
      {
        title: 'Challenge a confident label',
        goal: 'Observe uncertainty when a post contains little evidence.',
        setup: 'Enter a short or ambiguous post, then inspect the label.',
        fields: [{ label: 'New post', value: 'Gift' }],
        observe:
          'The example may show Language uncertain or Not identified instead of assigning a named language. A short word can also be confidently misclassified; the score is not proof of meaning.',
      },
    ],
    sources: [
      {
        label: 'Language Detector API',
        url: 'https://developer.chrome.com/docs/ai/language-detection',
      },
    ],
    reviewedOn: '2026-11-15',
  },
  {
    id: 'summarizer',
    label: 'Summarizer',
    eyebrow: 'Built-in AI · API 3',
    title: 'Summarizer',
    summary:
      'Condense longer English content with a focused summarization session and explicit task options.',
    status: 'Stable',
    statusDetail: 'Stable from Chrome 138 on supported desktop environments.',
    prerequisites: [
      'Provide enough source material to contain real signal.',
      'Review the summary against the original before relying on it.',
    ],
    goodFor: [
      'Article previews, meeting highlights, and support-thread overviews.',
      'Helping a reader decide whether longer content is relevant.',
    ],
    avoidFor: [
      'Replacing a source where every qualification matters.',
      'Summarizing content that exceeds the model context without a chunking strategy.',
    ],
    playground:
      'Catch me up summarizes a fictional community discussion above the original replies. Add a local reply to mark the previous summary stale, then refresh explicitly. The adapter uses short key points, plain text, and English input, context, and output.',
    observe: [
      'The result should be much shorter than the source.',
      'Important facts may be selected differently across runs. Check confirmed decisions against proposals and open questions in the source.',
      'A new reply marks an existing summary out of date; adding text does not start inference.',
      'A fluent sentence is not proof that every detail is correct.',
    ],
    limitations: [
      'The small context window and output length constrain dense documents.',
      'This example does not stream or chunk long sources. Replies and summaries stay local and reset when the feature unmounts.',
    ],
    lifecycle:
      'Reuse a task session with the same options and destroy it when the feature unmounts.',
    demoId: 'summarizer',
    exercises: [
      {
        title: 'Catch up on a discussion',
        goal: 'See a summary in the context of the original conversation.',
        setup: 'Choose Catch me up on the repair café thread.',
        fields: [],
        observe:
          'The summary appears above all original replies. Compare its time, venue, owners, and open questions with the source. A short summary can omit details.',
      },
      {
        title: 'Update the conversation',
        goal: 'Keep an old summary distinct from new replies.',
        setup: 'Add this local reply, then choose Catch me up again.',
        fields: [
          {
            label: 'Reply',
            value:
              'The caretaker confirmed the side entrance will be open. I can bring a sewing machine.',
          },
        ],
        observe:
          'The old summary stays visible with a new-reply marker. Only explicit refresh includes the new reply; the session is reused.',
      },
      {
        title: 'Cancel or dismiss a summary',
        goal: 'Stop unnecessary work without losing the discussion.',
        setup:
          'Start Catch me up, then choose Cancel or press Escape. Use Dismiss summary to remove an existing summary.',
        fields: [],
        observe:
          'Cancel preserves a previous summary and all source replies. Dismiss removes the summary. A late response cannot reopen dismissed output or replace a summary after the thread changes.',
      },
    ],
    sources: [
      {
        label: 'Summarizer API',
        url: 'https://developer.chrome.com/docs/ai/summarizer-api',
      },
    ],
    reviewedOn: '2026-11-15',
  },
  {
    id: 'prompt',
    label: 'Prompt',
    eyebrow: 'Built-in AI · API 4',
    title: 'Prompt',
    summary:
      'Use Chrome’s general-purpose language model for tasks that do not fit a narrower API.',
    status: 'Stable',
    statusDetail:
      'Stable on the web from Chrome 148; sampling parameters remain separately gated.',
    prerequisites: [
      'Ask an English question about the fictional headphone comparison.',
      'Treat every response as untrusted generated text.',
      'Each question is independent: the demo clones an untouched base containing the comparison facts.',
    ],
    goodFor: [
      'Small explanations, classifications, transformations, and structured drafts.',
      'Prototyping a language task before deciding whether a focused API fits.',
    ],
    avoidFor: [
      'Current facts without supplied grounding.',
      'Assuming requested JSON text has been validated against a schema.',
    ],
    playground:
      'Compare three fictional headphones and ask about budget, weight, battery, or a missing detail. Product cards and the system message use the same bundled facts. Suggestions fill the composer; only Ask starts inference. Below it, a local image can produce alt text and a study planner shows streamed output with Stop.',
    observe: [
      'Specific constraints produce more inspectable answers.',
      'A fresh clone keeps earlier answers out of later questions. Compare every answer with the visible product facts.',
      'Small local models can miss constraints or invent details.',
    ],
    limitations: [
      'The page includes independent text, image, and streaming examples. It does not expose token counters, audio, or response constraints. Image availability is checked separately from text.',
      'Knowledge can be incomplete or stale; the model is not a source of truth.',
    ],
    lifecycle:
      'Reuse the untouched base session. Clone per question and destroy each fork in finally; abort canceled work and destroy the base on cleanup.',
    demoId: 'prompt',
    exercises: [
      {
        title: 'Compare against a budget',
        goal: 'Use the listed facts to narrow a choice.',
        fields: [
          {
            label: 'Question about these headphones',
            value: 'Which has noise cancellation under €150?',
          },
        ],
        observe:
          'Harbor Plus fits both constraints in the sample. Check the generated answer against the cards instead of assuming it is correct.',
      },
      {
        title: 'Ask about a missing specification',
        goal: 'See whether the model respects the boundary of its source.',
        fields: [
          {
            label: 'Question about these headphones',
            value: 'Are any waterproof?',
          },
        ],
        observe:
          'Water resistance is not listed. The answer should acknowledge that rather than inventing a rating. System instructions cannot guarantee this behavior.',
      },
      {
        title: 'Keep questions independent',
        goal: 'Understand why this experience clones a base session.',
        setup:
          'Ask one question, then change it and ask again. Try Cancel or Escape during a refresh, or Dismiss answer.',
        fields: [
          {
            label: 'Question about these headphones',
            value: 'Which has the longest battery life?',
          },
        ],
        observe:
          'Each answer stays paired with its submitted question. Earlier answers are not sent into the next fork. Cancel keeps the last result; Dismiss removes it and focuses the composer.',
      },
      {
        title: 'Draft alt text from a local image',
        goal: 'See an image message alongside a text instruction.',
        setup:
          'Choose a PNG, JPEG, or WebP image up to 10 MB in the Image input section, then select Draft alt text.',
        fields: [],
        observe:
          'Selection only previews the file. Inference starts explicitly and runs locally in supported Chrome. Replacing or removing the image cancels old work. Check the generated description against the photo.',
      },
      {
        title: 'Watch a plan arrive in chunks',
        goal: 'See promptStreaming publish partial output before completion.',
        setup:
          'Choose Build plan in the Streaming output section. Try Stop, Escape, and Dismiss study plan.',
        fields: [
          {
            label: 'Study topic and time budget',
            value: 'Learn CSS Grid in 30 minutes',
          },
        ],
        observe:
          'Chunks append to one draft. Stop keeps incomplete text; a new run starts fresh. Changing the input does not relabel an older result, and late chunks cannot reopen a dismissed plan.',
      },
    ],
    sources: [
      {
        label: 'Prompt API',
        url: 'https://developer.chrome.com/docs/ai/prompt-api',
      },
      {
        label: 'Structured output with the Prompt API',
        url: 'https://developer.chrome.com/docs/ai/structured-output-for-prompt-api',
      },
    ],
    reviewedOn: '2026-11-15',
  },
  {
    id: 'writer',
    label: 'Writer',
    eyebrow: 'Built-in AI · API 5',
    title: 'Writer',
    summary:
      'Create new editable content from an idea and optional context instead of transforming an existing draft.',
    status: 'Developer trial',
    statusDetail:
      'Experimental writing-assistance API; verify current trial access.',
    prerequisites: [
      'Check the current Writer API guide for experimental access. Its localhost setup currently names chrome://flags/#writer-api.',
      'Use English input and output in this focused lesson.',
    ],
    goodFor: [
      'Drafting messages, reviews, support requests, and introductions.',
      'Turning structured context into a first editable version.',
    ],
    avoidFor: [
      'Publishing generated content without review.',
      'Using Writer when the real task is to preserve and transform an existing text.',
    ],
    playground:
      'The noticeboard turns event name, time, place, and optional details into an AI suggestion. Use draft explicitly transfers it into Your announcement, which remains editable even when inference is unavailable.',
    observe: [
      'Context should contribute factual details without becoming the task itself.',
      'Changing event facts cancels pending generation and clears any suggestion; the editable announcement is preserved.',
      'The generated draft never silently replaces learner input.',
    ],
    limitations: [
      'The demo fixes language, tone, format, and length options.',
      'Output quality depends strongly on the distinction between idea and context.',
    ],
    lifecycle:
      'Reuse a Writer with fixed options, abort unwanted generation, and destroy it when the demo unmounts.',
    demoId: 'writer',
    exercises: [
      {
        title: 'Draft an event announcement',
        goal: 'Generate a practical invitation from supplied facts.',
        setup:
          'Choose Draft announcement for the sample event, check the suggestion, then choose Use draft.',
        fields: [],
        observe:
          'The suggestion should retain the event time, place, free entry, and repair limits. Only Use draft replaces Your announcement. Generated details still need checking.',
      },
      {
        title: 'Keep your edits',
        goal: 'Separate generation from the editable document.',
        setup:
          'Enter this in Your announcement, generate a suggestion, then edit your text while the model runs. Try Discard, Cancel, or Escape.',
        fields: [
          {
            label: 'Your announcement',
            value:
              'Neighbors, join us for an afternoon of practical repairs. Please bring one item.',
          },
        ],
        observe:
          'Generation and cancellation leave your editor intact. Use draft is the explicit replacement action; it focuses the editor for further changes.',
      },
      {
        title: 'Change the event facts',
        goal: 'Invalidate an outdated suggestion without losing your document.',
        setup:
          'Generate a suggestion, then change Details. Generate again to use the new facts.',
        fields: [
          {
            label: 'Details',
            value:
              'Free entry. Bring a bicycle for simple repairs. No electrical repairs. Registration and accessibility details have not been confirmed.',
          },
        ],
        observe:
          'Changing facts clears the old suggestion and cancels pending work, while the existing announcement remains yours. The model should not invent registration links or accessibility claims.',
      },
    ],
    sources: [
      {
        label: 'Writer API',
        url: 'https://developer.chrome.com/docs/ai/writer-api',
      },
    ],
    reviewedOn: '2026-11-15',
  },
  {
    id: 'rewriter',
    label: 'Rewriter',
    eyebrow: 'Built-in AI · API 6',
    title: 'Rewriter',
    summary:
      'Transform existing content by one visible tone or length choice while keeping the original available.',
    status: 'Developer trial',
    statusDetail:
      'Experimental writing-assistance API; verify current trial access.',
    prerequisites: [
      'Check the current Rewriter guide for experimental access. Its localhost setup currently names chrome://flags/#rewriter-api.',
      'Choose one of the demo’s exact tone or length changes.',
    ],
    goodFor: [
      'Making an existing message more formal or casual.',
      'Expanding or condensing text while preserving its intent.',
    ],
    avoidFor: [
      'Creating a new document from a bare idea.',
      'Silently overwriting the original text.',
    ],
    playground:
      'The message editor shows a separate tone or length suggestion. Only Apply replaces Your message. Undo restores the exact previous text until manual editing starts. Editing the source or setting clears candidates and cancels old work.',
    observe: [
      'Tone changes should preserve facts.',
      'Length changes can introduce or omit nuance.',
      'Changing the option destroys the previous session and checks availability for the selected setting; it does not start inference.',
    ],
    limitations: [
      'The API can still alter meaning while producing fluent prose.',
      'The demo applies one transformation at a time.',
    ],
    lifecycle:
      'Destroy the old Rewriter before creating one with a different immutable tone or length option.',
    demoId: 'rewriter',
    exercises: [
      {
        title: 'Make a message more formal',
        goal: 'Change tone while preserving checkable details.',
        setup:
          'Choose More formal, then Rewrite. Compare the suggestion with Your message before choosing Apply.',
        fields: [
          {
            label: 'Your message',
            value:
              'Hey, can you send me the accessibility report by Friday? I need it for the review.',
          },
        ],
        observe:
          'Friday and the reason should survive. The source stays unchanged until Apply, and generated output is not a guarantee of preserved meaning.',
      },
      {
        title: 'Condense a repetitive update',
        goal: 'See whether shorter output keeps the decision.',
        setup:
          'Choose Shorter, then Rewrite. Try editing the source or changing Adjust while generation is running.',
        fields: [
          {
            label: 'Your message',
            value:
              'After looking at all of the available options and talking through each one as a team, we have decided that we will use the browser Translator API for the prototype because it keeps short-lived text on the device.',
          },
        ],
        observe:
          'The choice and privacy reason should survive. A source or option change clears the old candidate and rejects late output. Changing options alone does not create a model.',
      },
      {
        title: 'Apply, undo, or discard',
        goal: 'Keep control of the message after generation.',
        setup:
          'Generate a suggestion and choose Discard. Generate again, choose Apply, then Undo. Apply again and manually edit the result.',
        fields: [],
        observe:
          'Discard preserves the message and focuses Rewrite. Apply focuses the editor; Undo restores the exact prior message. Manual edits remove Undo so it cannot overwrite later work. Cancel and Escape preserve the source.',
      },
    ],
    sources: [
      {
        label: 'Rewriter API',
        url: 'https://developer.chrome.com/docs/ai/rewriter-api',
      },
    ],
    reviewedOn: '2026-11-15',
  },
  {
    id: 'proofreader',
    label: 'Proofreader',
    eyebrow: 'Built-in AI · API 7',
    title: 'Proofreader',
    summary:
      'Inspect grammar, spelling, and punctuation corrections as character ranges in the text you submitted.',
    status: 'Developer trial',
    statusDetail: 'Experimental proofreading API; verify current trial access.',
    prerequisites: [
      'Check the current Proofreader guide for experimental access. Its localhost setup currently names chrome://flags/#proofreader-api.',
      'Use English text in this focused lesson.',
    ],
    goodFor: [
      'Reviewing messages, comments, notes, and editable documents.',
      'Highlighting a suggested change in place before a person accepts it.',
    ],
    avoidFor: [
      'Silently replacing user-authored text.',
      'Treating style preferences as objective grammatical errors.',
    ],
    playground:
      'The café-review editor underlines returned suggestions in the exact submitted text. Hover, focus, or tap an underline to inspect the replacement. Edit review returns to the unchanged original. The tab does not apply corrections or render a corrected alternative.',
    observe: [
      'Correction indices refer to the submitted original, so the demo marks each range in place.',
      'A successful run can legitimately return zero corrections.',
      'A correction can have an empty range, which is shown as a small insertion marker. Deletion suggestions show the original text to remove; neither changes the review.',
    ],
    limitations: [
      'Chrome does not implement the specified includeCorrectionTypes and includeCorrectionExplanations options yet, so categories and explanations are absent.',
      'The API focuses on proofreading rather than broad rewriting.',
      'Suggestions still require user review.',
    ],
    lifecycle:
      'Own one Proofreader, abort the active request when canceled, and destroy the session on unmount.',
    demoId: 'proofreader',
    exercises: [
      {
        title: 'Inspect a review in place',
        goal: 'See corrections alongside the unchanged source.',
        setup:
          'Choose Check writing for the sample café review. Hover an underline, or focus it with the keyboard, to inspect the replacement.',
        fields: [],
        observe:
          'The review is not rewritten. The hover box shows the proposed replacement only; Chrome does not currently supply explanations. Escape dismisses the box. No Apply or Fix action is available.',
      },
      {
        title: 'Check spelling and punctuation',
        goal: 'Inspect returned offsets without changing text.',
        setup: 'Choose Edit review, enter the text below, then Check writing.',
        fields: [
          {
            label: 'Your review',
            value:
              'The café recieved our booking however it didnt reserve a table.',
          },
        ],
        observe:
          'Spelling, apostrophe, and punctuation suggestions may be separate or overlap. Overlaps are grouped in one underline; missing text has a small marker. Hover or tap to inspect the correction.',
      },
      {
        title: 'Distinguish no suggestions from no support',
        goal: 'Keep success, capability, and input changes separate.',
        setup: 'Edit the review and check this sentence.',
        fields: [
          {
            label: 'Your review',
            value: 'The café was welcoming, and our drinks arrived quickly.',
          },
        ],
        observe:
          'A successful check can report No suggestions found; this is not a guarantee of correctness. Unsupported browsers keep the editor available. Edits or cancellation reject results from an old input snapshot.',
      },
    ],
    sources: [
      {
        label: 'Proofreader API',
        url: 'https://developer.chrome.com/docs/ai/proofreader-api',
      },
    ],
    reviewedOn: '2026-11-15',
  },
  {
    id: 'webmcp',
    label: 'WebMCP overview',
    eyebrow: 'Agentic web',
    title: 'WebMCP',
    summary:
      'Expose structured website actions to browser agents while keeping the human interface visible and usable.',
    status: 'Origin trial',
    statusDetail: 'Origin trial from Chrome 149; local testing uses Chrome flags.',
    prerequisites: [
      'Enable chrome://flags/#enable-webmcp-testing and relaunch Chrome.',
      'For the built-in DevTools pane, also enable chrome://flags/#devtools-webmcp-support.',
      'Keep the page open: WebMCP tools require a visible browsing context.',
    ],
    goodFor: [
      'Reliable agent access to forms, navigation, state changes, and application actions.',
      'Progressively enhancing an existing human-first interface.',
    ],
    avoidFor: [
      'Replacing authentication, authorization, validation, or user control.',
      'Describing WebMCP as an on-device inference API.',
    ],
    playground:
      'The WebMCP track separates a conceptual introduction from one semantic-form tool and one JavaScript-registered tool.',
    workflow: {
      title: 'Test tools with Chrome DevTools',
      steps: [
        'Open chrome://flags/#enable-webmcp-testing, set it to Enabled, and relaunch Chrome.',
        'Open chrome://flags/#devtools-webmcp-support, set it to Enabled, and relaunch Chrome if required.',
        'Open either runnable WebMCP demo so its tool is mounted on the page.',
        'Open Chrome DevTools, select Application, then select WebMCP in the Application sidebar.',
        'Choose a tool under Available Tools to inspect its name, description, type, and inputs.',
        'Enter parameters in the manual test area and choose Run tool.',
        'Select the call under Invoked Tools to inspect its status, exact Input, Output, or error.',
      ],
    },
    observe: [
      'Tools appear only while their owning demo is mounted.',
      'Agent calls update the same visible state a person uses.',
      'Tool input and output remain inspectable in Chrome DevTools.',
    ],
    limitations: [
      'Agents must visit the page to discover its tools.',
      'Origin isolation and the tools permissions policy gate availability.',
      'A tool contract can expose powerful actions, so normal application security still applies.',
    ],
    lifecycle:
      'Register only tools relevant to current page state and remove or abort them when their owning UI unmounts.',
    exercises: [],
    sources: [
      webmcpOverview,
      webmcpBestPractices,
      webmcpSecurity,
      webmcpDevtools,
    ],
    reviewedOn: '2026-07-24',
  },
  {
    id: 'webmcp-declarative',
    label: 'Declarative API',
    eyebrow: 'WebMCP · Declarative',
    title: 'Turn a semantic form into a tool',
    summary:
      'Annotate a normal HTML form so an agent sees its name, purpose, fields, requirements, and allowed values.',
    status: 'Origin trial',
    statusDetail:
      'Origin trial from Chrome 149; local testing uses Chrome flags.',
    prerequisites: [
      'Use a browser with WebMCP enabled and open this demo so its form is mounted.',
      'Open Chrome DevTools → Application → WebMCP, select addRepairRequest, and enter name, item, and details.',
      'Run tool fills the form and waits for review. Click Add request to complete it, or Clear form to reset the pending fill.',
    ],
    goodFor: [
      'Existing forms whose labels, names, types, and required fields already describe the action.',
      'Keeping person and agent workflows aligned through one semantic surface.',
    ],
    avoidFor: [
      'Hidden actions that have no meaningful human form.',
      'Auto-submitting consequential forms without deliberate review and security design.',
    ],
    playground:
      'The repair desk adds validated requests to a component-local queue. Human and assistant fills use the same uncontrolled form and FormData validation. There is no service submission, model inference, or persistence.',
    workflow: {
      title: 'Inspect and run the form tool',
      steps: [
        'Open Chrome DevTools → Application → WebMCP and select addRepairRequest.',
        'Enter name, item (bicycle or clothing), and details, then choose Run tool.',
        'The page receives toolactivated after fields are filled. Review those visible values.',
        'Click Add request to complete the call through preventDefault and respondWith.',
        'Compare the visible queue entry and confirmation with the returned tool output. Clear form cancels/reset fills without clearing the queue.',
      ],
    },
    observe: [
      'Form annotations and native controls define the tool schema without registerTool.',
      'An assistant fill does not add a queue entry until the form is reviewed and submitted.',
      'Chrome 156+ dispatches toolactivated/toolcancel on document.modelContext. Older trial builds used window; the adapter supports both targets.',
    ],
    limitations: [
      'The component deliberately omits toolautosubmit and does not expose an auto-submit toggle.',
      'Native constraints describe the schema; shared submission validation still checks trimmed strings, item membership, and size limits.',
      'All requests are local demo data and disappear on unmount or reload.',
    ],
    lifecycle:
      'Mounting the annotated form exposes the tool; removing it unregisters it. The hook filters events by tool name and removes its event listeners on cleanup. There is no model session.',
    demoId: 'webmcp-declarative',
    exercises: [
      {
        title: 'Fill and review a repair request',
        goal: 'See an assistant use the same visible form as a person.',
        setup:
          'Run addRepairRequest from DevTools with these parameters, review the page, then click Add request.',
        fields: [
          { label: 'name', value: 'Ada' },
          { label: 'item', value: 'bicycle' },
          { label: 'details', value: 'The rear tire is flat.' },
        ],
        observe:
          'No queue entry appears on activation alone. Submitting adds an Assistant-assisted request and returns the same confirmation text.',
        expected:
          'The invocation completes with a local request id and the submitted details in Output.',
      },
      {
        title: 'Reject an empty description',
        goal: 'Keep invalid requests out of the queue.',
        setup:
          'Try calling the tool with whitespace-only details; if the browser pre-fills it, click Add request to exercise application validation.',
        fields: [
          { label: 'name', value: 'Grace' },
          { label: 'item', value: 'clothing' },
          { label: 'details', value: '   ' },
        ],
        observe:
          'The page shows validation feedback without adding a request. Schema/HTML validation can reject malformed input before application submission.',
        expected:
          'A browser/schema rejection or an application validation error is returned, without a new queue entry.',
      },
      {
        title: 'Cancel a pending fill',
        goal: 'Reset the agent workflow without touching existing requests.',
        setup:
          'Run addRepairRequest with valid values, then choose Clear form before submission.',
        fields: [
          { label: 'name', value: 'Sam' },
          { label: 'item', value: 'clothing' },
          { label: 'details', value: 'A button is loose on my coat.' },
        ],
        observe:
          'The pending fill resets. Previous queue entries stay intact, and no new request is added. Leaving the tab removes the form tool.',
        expected: 'The pending agent operation ends without a new queue entry.',
      },
    ],
    sources: [
      {
        label: 'WebMCP Declarative API',
        url: 'https://developer.chrome.com/docs/ai/webmcp/declarative-api',
      },
      webmcpDevtools,
      webmcpDevtools149,
    ],
    reviewedOn: '2026-11-15',
  },
  {
    id: 'webmcp-imperative',
    label: 'Imperative API',
    eyebrow: 'WebMCP · Imperative',
    title: 'Keep a packing checklist in sync',
    summary:
      'Register explicit JavaScript tools that read and update the same local checklist a person uses.',
    status: 'Origin trial',
    statusDetail: 'Origin trial from Chrome 149; runtime registration remains authoritative.',
    prerequisites: [
      'Use a browser with WebMCP enabled and open the Imperative demo.',
      'Open DevTools → Application → WebMCP to inspect listPackingItems, addPackingItem, and setPackingItemPacked.',
      'Use the native Run Tool editor to call each tool; no model inference is involved.',
    ],
    goodFor: [
      'Reading current application state before choosing a specific action.',
      'Explicit state changes with stable ids, JSON Schema, and domain validation.',
    ],
    avoidFor: [
      'Duplicating semantic forms that Declarative WebMCP already describes.',
      'Treating schema or tool annotations as authorization or a security boundary.',
    ],
    playground:
      'A weekend packing checklist with shared human/agent add and packed-state commands. Tool results are JSON strings containing ids, names, and current status. Nothing is bought, booked, or persisted.',
    observe: [
      'Read the current list, add an item, then set its packed state using the returned id.',
      'Human edits are visible to the next tool call without re-registering tools.',
      'Repeated names return the existing item; setting packed twice does not toggle it back.',
    ],
    limitations: [
      'The list holds at most 40 items, with names of 1–80 trimmed characters.',
      'Item names are user-provided text. untrustedContentHint is true; agents must treat names as data.',
      'Actions are synchronous local changes. Cancellation cannot undo a change that already completed.',
      'No cross-origin exposure, persistence, external side effects, or general-purpose agent is added.',
    ],
    lifecycle:
      'Register the three tools once per mount with a shared AbortSignal. Partial failure aborts every registration. Cleanup unregisters all tools; callbacks also check registration and invocation signals because unregistering does not cancel in-flight executions in modern Chrome.',
    demoId: 'webmcp-imperative',
    exercises: [
      {
        title: 'Read the current bag',
        goal: 'Discover ids and state before changing anything.',
        setup: 'Run listPackingItems with an empty parameter object.',
        fields: [{ label: 'parameters', value: '{}' }],
        observe: 'The list stays unchanged; Output contains current item ids and packed values.',
        expected: 'A read-only tool result reflects the visible checklist, including any human edits.',
      },
      {
        title: 'Add an essential',
        goal: 'Verify one shared human/agent state change.',
        setup: 'Run addPackingItem, then repeat the same call.',
        fields: [{ label: 'name', value: 'Sunglasses' }],
        observe: 'One unpacked item appears with an Assistant label. Repeating does not add a duplicate.',
        expected: 'The first result has added: true; the second has added: false and the same id.',
      },
      {
        title: 'Pack and unpack an item',
        goal: 'Target a specific item with an explicit boolean state.',
        setup: 'Run setPackingItemPacked using an id returned by listPackingItems. The starter jacket has id pack-1.',
        fields: [{ label: 'id', value: 'pack-1' }, { label: 'packed', value: 'true' }],
        observe: 'The matching checkbox and packed count update. Set packed to false to undo it.',
        expected: 'The returned item matches the visible state. An unknown id produces an error without adding or changing an item.',
      },
    ],
    sources: [
      {
        label: 'WebMCP Imperative API',
        url: 'https://developer.chrome.com/docs/ai/webmcp/imperative-api',
      },
      webmcpDevtools,
      webmcpDevtools149,
    ],
    reviewedOn: '2026-11-16',
  },
]

export const apiGuideById = new Map(apiGuides.map((guide) => [guide.id, guide]))
export const documentationArticleById = new Map(
  documentationArticles.map((article) => [article.id, article]),
)
