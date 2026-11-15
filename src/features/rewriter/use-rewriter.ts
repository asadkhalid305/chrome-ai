import { useChromeAiSession } from '../../chrome-ai/use-chrome-ai-session'
import {
  rewriterApi,
  type RewriteChange,
  type RewriterAdapter,
  type RewriterSession,
} from './rewriter-api'

export function useRewriter(
  change: RewriteChange = 'more-formal',
  adapter: RewriterAdapter = rewriterApi,
) {
  // Tone and length are immutable native options. The shared reset lifecycle
  // owns cancellation, late creation cleanup, and re-probing for the exact pair.
  const session = useChromeAiSession<RewriterSession, string>({
    availability: () => adapter.availability(change),
    create: (onDownloadProgress, signal) =>
      adapter.create(change, onDownloadProgress, signal),
    resetKey: change,
  })

  async function rewrite(input: string) {
    if (!input.trim()) return
    await session.run(async (rewriter, signal) => {
      const text = await rewriter.rewrite(input, {
        context:
          'Keep the meaning of this message, and keep every date, time, place, number, and version it mentions. Do not add facts, promises, or requests.',
        signal,
      })
      if (!text.trim())
        throw new Error('The model returned an empty rewrite. Try again.')
      return text.trim()
    })
  }
  function clearSuggestion() {
    session.cancel()
    session.setResult(null)
  }
  return {
    ...session.state,
    output: session.result ?? '',
    rewrite,
    clearSuggestion,
    cancel: session.cancel,
  }
}
