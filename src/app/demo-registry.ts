import type { ComponentType } from 'react'

import { LanguageDetectorDemo } from '../features/language-detector/language-detector-demo'
import { LanguageDetectorPlayground } from '../features/language-detector/language-detector-playground'
import { PromptDemo } from '../features/prompt/prompt-demo'
import { PromptPlayground } from '../features/prompt/prompt-playground'
import { ProofreaderDemo } from '../features/proofreader/proofreader-demo'
import { ProofreaderPlayground } from '../features/proofreader/proofreader-playground'
import { RewriterDemo } from '../features/rewriter/rewriter-demo'
import { RewriterPlayground } from '../features/rewriter/rewriter-playground'
import { SummarizerDemo } from '../features/summarizer/summarizer-demo'
import { SummarizerPlayground } from '../features/summarizer/summarizer-playground'
import { TranslatorDemo } from '../features/translator/translator-demo'
import { TranslatorPlayground } from '../features/translator/translator-playground'
import { WebmcpDeclarativeDemo } from '../features/webmcp-declarative/webmcp-declarative-demo'
import { WebmcpDeclarativePlayground } from '../features/webmcp-declarative/webmcp-declarative-playground'
import { WebmcpImperativeDemo } from '../features/webmcp-imperative/webmcp-imperative-demo'
import { WebmcpImperativePlayground } from '../features/webmcp-imperative/webmcp-imperative-playground'
import { WebMcpIntro } from '../features/webmcp/webmcp-intro'
import { WriterDemo } from '../features/writer/writer-demo'
import { WriterPlayground } from '../features/writer/writer-playground'
import { accentForPosition, type DemoAccent } from '../theme/accent'
import { webmcpTrackEnabled } from './feature-flags'
import type { DemoId } from './navigation'

export interface Demo {
  id: DemoId
  label: string
  component: ComponentType<{ accent: DemoAccent }>
  accent: DemoAccent
  track?: 'webmcp'
  practical?: ComponentType<{ accent: DemoAccent }>
}

type DemoDefinition = Omit<Demo, 'accent'>

// Adding a lesson means adding one entry here and one id to `demoIds` in
// navigation.ts. Order is the curriculum order, and it also decides each demo's
// accent color, so a new demo cannot repeat its neighbor's color by accident.
const apiDemos: DemoDefinition[] = [
  {
    id: 'translator',
    label: 'Translator',
    component: TranslatorPlayground,
    practical: TranslatorDemo,
  },
  {
    id: 'language-detector',
    label: 'Language Detector',
    component: LanguageDetectorPlayground,
    practical: LanguageDetectorDemo,
  },
  {
    id: 'summarizer',
    label: 'Summarizer',
    component: SummarizerPlayground,
    practical: SummarizerDemo,
  },
  {
    id: 'prompt',
    label: 'Prompt',
    component: PromptPlayground,
    practical: PromptDemo,
  },
  {
    id: 'writer',
    label: 'Writer',
    component: WriterPlayground,
    practical: WriterDemo,
  },
  {
    id: 'rewriter',
    label: 'Rewriter',
    component: RewriterPlayground,
    practical: RewriterDemo,
  },
  {
    id: 'proofreader',
    label: 'Proofreader',
    component: ProofreaderPlayground,
    practical: ProofreaderDemo,
  },
]

const webmcpDemos: DemoDefinition[] = [
  {
    id: 'webmcp',
    label: 'Introduction',
    component: WebMcpIntro,
    track: 'webmcp',
  },
  {
    id: 'webmcp-declarative',
    label: 'Declarative API',
    component: WebmcpDeclarativePlayground,
    practical: WebmcpDeclarativeDemo,
    track: 'webmcp',
  },
  {
    id: 'webmcp-imperative',
    label: 'Imperative API',
    component: WebmcpImperativePlayground,
    practical: WebmcpImperativeDemo,
    track: 'webmcp',
  },
]

// Accents are assigned over the full catalog, not the visible subset, so
// toggling the WebMCP flag cannot recolor the built-in-AI demos. The
// documentation pages read this map so a guide always matches its demo tab.
const accentByDemoId = new Map<DemoId, DemoAccent>(
  [...apiDemos, ...webmcpDemos].map((demo, index) => [
    demo.id,
    accentForPosition(index),
  ]),
)

export function accentForDemoId(demoId: DemoId): DemoAccent {
  return accentByDemoId.get(demoId) ?? 'blue'
}

export const visibleDemos: Demo[] = (
  webmcpTrackEnabled ? [...apiDemos, ...webmcpDemos] : apiDemos
).map((demo) => ({ ...demo, accent: accentForDemoId(demo.id) }))

export const visibleDemoIds = new Set<string>(
  visibleDemos.map((demo) => demo.id),
)

export function isDemoVisible(demoId: DemoId) {
  return visibleDemoIds.has(demoId)
}
