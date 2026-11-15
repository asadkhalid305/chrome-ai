import { useChromeAiSession } from '../../chrome-ai/use-chrome-ai-session'
import type { PromptAdapter, PromptSession } from './prompt-api'
import { imagePromptApi } from './image-prompt-api'

export function useImagePrompt(adapter: PromptAdapter = imagePromptApi) {
  const session = useChromeAiSession<PromptSession, string>({
    availability: () => adapter.availability(),
    create: (onProgress, signal) => adapter.create(onProgress, signal),
  })

  async function describe(image: File) {
    return session.run(async (base, signal) => {
      const question = await base.clone({ signal })
      try {
        signal.throwIfAborted()
        const text = await question.prompt(
          [
            {
              role: 'user',
              content: [
                { type: 'text', value: 'Draft alt text for this image.' },
                { type: 'image', value: image },
              ],
            },
          ],
          { signal },
        )
        if (!text.trim())
          throw new Error('The model returned empty alt text. Try again.')
        return text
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
    output: session.result,
    describe,
    clear,
    cancel: session.cancel,
  }
}
