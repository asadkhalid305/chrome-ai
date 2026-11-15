import { useChromeAiSession } from '../../chrome-ai/use-chrome-ai-session'
import { promptApi, type PromptAdapter, type PromptSession } from './prompt-api'

interface ComparisonAnswer {
  question: string
  text: string
}

export function usePrompt(adapter: PromptAdapter = promptApi) {
  const session = useChromeAiSession<PromptSession, ComparisonAnswer>({
    availability: () => adapter.availability(),
    create: (onDownloadProgress, signal) =>
      adapter.create(onDownloadProgress, signal),
    keepPreviousResult: true,
  })

  async function prompt(input: string) {
    const question = input.trim()
    if (!question) return
    return session.run(async (languageModel, signal) => {
      // The base contains only the supplied facts. Discard the question's fork
      // even on failure, cancellation, or creation finishing after cleanup.
      const questionSession = await languageModel.clone({ signal })
      try {
        signal.throwIfAborted()
        const text = await questionSession.prompt(question, { signal })
        if (!text.trim())
          throw new Error('The model returned an empty answer. Try again.')
        return { question, text }
      } finally {
        questionSession.destroy()
      }
    })
  }

  function clearAnswer() {
    session.cancel()
    session.setResult(null)
  }

  return {
    ...session.state,
    answer: session.result,
    prompt,
    cancel: session.cancel,
    clearAnswer,
  }
}
