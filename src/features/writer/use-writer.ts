import { useChromeAiSession } from '../../chrome-ai/use-chrome-ai-session'
import { writerApi, type WriterAdapter, type WriterSession } from './writer-api'

export function useWriter(adapter: WriterAdapter = writerApi) {
  const session = useChromeAiSession<WriterSession, string>({
    availability: () => adapter.availability(),
    create: (onDownloadProgress, signal) =>
      adapter.create(onDownloadProgress, signal),
  })

  async function write(idea: string, context: string) {
    await session.run(async (writer, signal) => {
      const text = await writer.write(idea, {
        // Chrome rejects an empty context string, so omit it entirely instead.
        context: context.trim() || undefined,
        signal,
      })
      if (!text.trim())
        throw new Error('The model returned an empty draft. Try again.')
      return text.trim()
    })
  }

  function clearSuggestion() {
    session.cancel()
    session.setResult(null)
  }

  return {
    ...session.state,
    suggestion: session.result ?? '',
    clearSuggestion,
    write,
    cancel: session.cancel,
  }
}
