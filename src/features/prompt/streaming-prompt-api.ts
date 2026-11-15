import {
  readBrowserApi,
  withDownloadMonitor,
} from '../../chrome-ai/browser-globals'

export const streamingPromptOptions = {
  expectedInputs: [{ type: 'text', languages: ['en'] }],
  expectedOutputs: [{ type: 'text', languages: ['en'] }],
} as const satisfies LanguageModelCreateCoreOptions

export interface StreamingPromptSession {
  clone(
    options?: LanguageModelCloneOptions,
  ): Promise<Pick<LanguageModel, 'promptStreaming' | 'destroy'>>
  destroy(): void
}
export interface StreamingPromptAdapter {
  availability(): Promise<Availability>
  create(
    onDownloadProgress: (progress: number) => void,
    signal?: AbortSignal,
  ): Promise<StreamingPromptSession>
}
export const streamingPromptApi: StreamingPromptAdapter = {
  async availability() {
    const factory = readBrowserApi<typeof LanguageModel>('LanguageModel')
    return factory
      ? factory.availability(streamingPromptOptions)
      : 'unavailable'
  },
  async create(onDownloadProgress, signal) {
    const factory = readBrowserApi<typeof LanguageModel>('LanguageModel')
    if (!factory)
      throw new Error('Streaming prompts are not available in this browser.')
    return factory.create(
      withDownloadMonitor(
        {
          ...streamingPromptOptions,
          signal,
          initialPrompts: [
            {
              role: 'system',
              content:
                'Create a practical study plan in English for the topic and time budget supplied by the user. Use four short numbered steps with time allocations and one concrete exercise each. Use plain text, under 180 words. Do not invent links or resources.',
            },
          ] satisfies [LanguageModelSystemMessage],
        },
        onDownloadProgress,
      ),
    )
  },
}
