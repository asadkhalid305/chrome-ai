import { useChromeAiSession } from '../../chrome-ai/use-chrome-ai-session'
import {
  streamingPromptApi,
  type StreamingPromptAdapter,
  type StreamingPromptSession,
} from './streaming-prompt-api'

interface StudyPlan {
  topic: string
  text: string
  complete: boolean
}

export function useStreamingPrompt(
  adapter: StreamingPromptAdapter = streamingPromptApi,
) {
  const session = useChromeAiSession<StreamingPromptSession, StudyPlan>({
    availability: () => adapter.availability(),
    create: (onProgress, signal) => adapter.create(onProgress, signal),
  })

  async function generate(input: string) {
    const topic = input.trim()
    if (!topic) return
    return session.run(async (base, signal) => {
      const question = await base.clone({ signal })
      try {
        signal.throwIfAborted()
        const stream = question.promptStreaming(topic, { signal })
        const reader = stream.getReader()
        let text = ''
        try {
          while (true) {
            const chunk = await reader.read()
            // Check after each await: canceled, superseded, and unmounted
            // operations must never publish a late chunk into React state.
            signal.throwIfAborted()
            if (chunk.done) break
            text += chunk.value
            if (text.trim()) session.setResult({ topic, text, complete: false })
          }
        } finally {
          reader.releaseLock()
        }
        if (!text.trim())
          throw new Error('The model returned an empty plan. Try again.')
        return { topic, text, complete: true }
      } finally {
        question.destroy()
      }
    })
  }
  function clear() {
    session.cancel()
    session.setResult(null)
  }
  return {
    ...session.state,
    plan: session.result,
    generate,
    clear,
    cancel: session.cancel,
  }
}
