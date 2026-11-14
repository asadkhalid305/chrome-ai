import { useChromeAiSession } from '../../chrome-ai/use-chrome-ai-session'
import {
  translatorApi,
  type TranslatorAdapter,
  type TranslatorOptions,
  type TranslatorSession,
} from './translator-api'

export type TranslationResult =
  { kind: 'selection'; text: string } | { kind: 'article'; blocks: string[] }

export function useTranslator(
  options: TranslatorOptions,
  adapter: TranslatorAdapter = translatorApi,
) {
  const session = useChromeAiSession<TranslatorSession, TranslationResult>({
    availability: () => adapter.availability(options),
    create: (onDownloadProgress, signal) =>
      adapter.create(options, onDownloadProgress, signal),
    // A new language pair must never reuse the previous pair's session.
    resetKey: `${options.sourceLanguage}-${options.targetLanguage}`,
  })

  async function translateSelection(input: string) {
    const result = await session.run(async (translator, signal) => ({
      kind: 'selection',
      text: await translator.translate(input, { signal }),
    }))
    return result?.kind === 'selection' ? result.text : undefined
  }

  async function translateArticle(blocks: readonly string[]) {
    const result = await session.run(async (translator, signal) => {
      const translated: string[] = []
      // Chrome processes translations sequentially. Keep block boundaries and
      // publish only a complete article, never a half-translated document.
      for (const block of blocks) {
        signal.throwIfAborted()
        const text = await translator.translate(block, { signal })
        if (!text.trim())
          throw new Error('The model returned an empty translation. Try again.')
        translated.push(text)
      }
      return { kind: 'article', blocks: translated }
    })
    return result?.kind === 'article' ? result.blocks : undefined
  }

  return {
    ...session.state,
    result: session.result,
    prepareSession: session.prepareSession,
    translateSelection,
    translateArticle,
    cancel: session.cancel,
  }
}
