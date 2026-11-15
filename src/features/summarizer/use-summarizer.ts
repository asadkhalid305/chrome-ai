import { useChromeAiSession } from '../../chrome-ai/use-chrome-ai-session'
import {
  summarizerApi,
  type SummarizerAdapter,
  type SummarizerSession,
} from './summarizer-api'

export function useSummarizer(adapter: SummarizerAdapter = summarizerApi) {
  const session = useChromeAiSession<SummarizerSession, string>({
    availability: () => adapter.availability(),
    create: (onDownloadProgress, signal) =>
      adapter.create(onDownloadProgress, signal),
  })

  async function summarize(input: string) {
    return session.run(async (summarizer, signal) => {
      const summary = await summarizer.summarize(input, {
        // Context frames the discussion; it is not a guarantee of accuracy.
        // The fixed type/format/length options stay visible in the adapter.
        context:
          'This is a community project discussion. Summarize agreed decisions and next actions. Preserve owners and times, and distinguish proposals and unresolved questions from confirmed decisions.',
        signal,
      })
      if (!summary.trim())
        throw new Error('The model returned an empty summary. Try again.')
      return summary
    })
  }

  return {
    ...session.state,
    output: session.result ?? '',
    summarize,
    cancel: session.cancel,
  }
}
