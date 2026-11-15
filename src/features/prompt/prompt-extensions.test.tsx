import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ImagePromptExample } from './image-prompt-example'
import { StreamingPromptExample } from './streaming-prompt-example'
import { PromptDemo } from './prompt-demo'
import { imagePromptApi, imagePromptOptions } from './image-prompt-api'
import {
  streamingPromptApi,
  streamingPromptOptions,
} from './streaming-prompt-api'

function nativeModel(
  options: {
    prompt?: ReturnType<typeof vi.fn>
    stream?: ReadableStream<string>
    availability?: Availability
  } = {},
) {
  const prompt =
    options.prompt ?? vi.fn(async () => 'A blue mug on a desk.\n\n  \n')
  const promptStreaming = vi.fn(
    () =>
      options.stream ??
      new ReadableStream<string>({
        start(c) {
          c.enqueue('Study CSS Grid.')
          c.close()
        },
      }),
  )
  const forkDestroy = vi.fn()
  const clone = vi.fn(async () => ({
    prompt,
    promptStreaming,
    destroy: forkDestroy,
  }))
  const destroy = vi.fn()
  const create = vi.fn(async () => ({ clone, destroy }))
  const availability = vi.fn(async () => options.availability ?? 'available')
  vi.stubGlobal('LanguageModel', { availability, create })
  return {
    prompt,
    promptStreaming,
    forkDestroy,
    clone,
    destroy,
    create,
    availability,
  }
}
const file = (name = 'photo.png') =>
  new File(['sample'], name, { type: 'image/png' })
async function choose(
  user: ReturnType<typeof userEvent.setup>,
  image = file(),
) {
  await user.upload(screen.getByLabelText('Choose image'), image)
  fireEvent.load(await screen.findByAltText('Selected image preview'))
  return image
}
beforeEach(() => {
  vi.stubGlobal(
    'URL',
    class extends URL {
      static createObjectURL = vi.fn(() => 'blob:local-image')
      static revokeObjectURL = vi.fn()
    },
  )
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('Prompt examples on one page', () => {
  it('keeps the three examples independent and does not create on mount', async () => {
    const { create, availability } = nativeModel()
    render(<PromptDemo accent="blue" />)
    await act(async () => {})
    expect(
      screen.getByRole('region', { name: 'Product questions' }),
    ).toBeVisible()
    expect(
      screen.getByRole('heading', { name: 'Alt text for a photo' }),
    ).toBeVisible()
    expect(
      screen.getByRole('heading', {
        name: 'A plan for your next study session',
      }),
    ).toBeVisible()
    expect(availability).toHaveBeenCalledTimes(3)
    expect(create).not.toHaveBeenCalled()
  })
  it.each([
    [imagePromptApi, imagePromptOptions],
    [streamingPromptApi, streamingPromptOptions],
  ] as const)(
    'checks and creates with the exact modality options',
    async (adapter, options) => {
      const { create, availability } = nativeModel()
      await adapter.availability()
      const controller = new AbortController()
      await adapter.create(vi.fn(), controller.signal)
      expect(availability).toHaveBeenCalledWith(options)
      expect(create).toHaveBeenCalledWith(
        expect.objectContaining({
          ...options,
          signal: controller.signal,
          monitor: expect.any(Function),
        }),
      )
    },
  )
})

describe('local image alt text', () => {
  it('previews locally without inference, then sends the File with text to a fresh fork', async () => {
    const { prompt, create, clone, forkDestroy } = nativeModel()
    const user = userEvent.setup()
    render(<ImagePromptExample accent="blue" />)
    const image = await choose(user)
    expect(create).not.toHaveBeenCalled()
    await user.click(screen.getByRole('button', { name: 'Draft alt text' }))
    expect(
      (await screen.findByText('A blue mug on a desk.')).textContent,
    ).toBe('A blue mug on a desk.')
    expect(prompt).toHaveBeenCalledWith(
      [
        {
          role: 'user',
          content: [
            { type: 'text', value: expect.any(String) },
            { type: 'image', value: image },
          ],
        },
      ],
      { signal: expect.any(AbortSignal) },
    )
    expect(clone).toHaveBeenCalledOnce()
    expect(forkDestroy).toHaveBeenCalledOnce()
  })
  it('validates size and type before preparation and waits for the image to load', async () => {
    const { create } = nativeModel()
    render(<ImagePromptExample accent="blue" />)
    const input = screen.getByLabelText('Choose image')
    fireEvent.change(input, {
      target: {
        files: [new File(['bad'], 'file.svg', { type: 'image/svg+xml' })],
      },
    })
    expect(screen.getByRole('alert')).toHaveTextContent('up to 10 MB')
    const large = file()
    Object.defineProperty(large, 'size', { value: 11 * 1024 * 1024 })
    fireEvent.change(input, { target: { files: [large] } })
    expect(screen.getByRole('alert')).toBeVisible()
    fireEvent.change(input, { target: { files: [file()] } })
    expect(
      screen.getByRole('button', { name: 'Draft alt text' }),
    ).toBeDisabled()
    fireEvent.error(await screen.findByAltText('Selected image preview'))
    expect(screen.getByRole('alert')).toHaveTextContent('could not be opened')
    expect(create).not.toHaveBeenCalled()
  })
  it.each(['replace', 'remove', 'escape'])(
    'rejects a late description after %s and revokes preview URLs',
    async (action) => {
      let resolve!: (text: string) => void
      const { forkDestroy } = nativeModel({
        prompt: vi.fn(
          () =>
            new Promise<string>((yes) => {
              resolve = yes
            }),
        ),
      })
      const user = userEvent.setup()
      const { unmount } = render(<ImagePromptExample accent="blue" />)
      await choose(user)
      await user.click(screen.getByRole('button', { name: 'Draft alt text' }))
      if (action === 'replace') await choose(user, file('replacement.png'))
      else if (action === 'remove')
        await user.click(screen.getByRole('button', { name: 'Remove image' }))
      else await user.keyboard('{Escape}')
      await act(async () => resolve('LATE IMAGE'))
      expect(screen.queryByText('LATE IMAGE')).not.toBeInTheDocument()
      expect(forkDestroy).toHaveBeenCalledOnce()
      unmount()
      expect(URL.revokeObjectURL).toHaveBeenCalled()
    },
  )
  it('renders output as text and keeps the preview available when image inference is unsupported', async () => {
    nativeModel({ availability: 'unavailable' })
    const user = userEvent.setup()
    render(<ImagePromptExample accent="blue" />)
    await choose(user)
    expect(screen.getByAltText('Selected image preview')).toBeVisible()
    expect(
      screen.getByRole('button', { name: 'Draft alt text' }),
    ).toBeDisabled()
    expect(
      screen.getByText('Image prompting is unavailable in this browser.'),
    ).toBeVisible()
  })
  it('retains the photo on failure and retries safely with plain-text output', async () => {
    const prompt = vi
      .fn()
      .mockRejectedValueOnce(new Error('Vision failed'))
      .mockResolvedValueOnce('<b>alt text</b>')
    const { create } = nativeModel({ prompt })
    const user = userEvent.setup()
    render(<ImagePromptExample accent="blue" />)
    await choose(user)
    await user.click(screen.getByRole('button', { name: 'Draft alt text' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Vision failed')
    await user.click(screen.getByRole('button', { name: 'Draft alt text' }))
    expect(await screen.findByText('<b>alt text</b>')).toBeVisible()
    expect(document.querySelector('b')).toBeNull()
    expect(create).toHaveBeenCalledOnce()
  })
})

describe('streamed study plan', () => {
  function controlledStream() {
    let controller!: ReadableStreamDefaultController<string>
    const stream = new ReadableStream<string>({
      start(c) {
        controller = c
      },
    })
    return {
      stream,
      get controller() {
        return controller
      },
    }
  }
  it('shows incremental chunks in order before completion and destroys the fork', async () => {
    const stream = controlledStream()
    const { promptStreaming, forkDestroy } = nativeModel({
      stream: stream.stream,
    })
    const user = userEvent.setup()
    render(<StreamingPromptExample accent="blue" />)
    await user.click(screen.getByRole('button', { name: 'Build plan' }))
    await act(async () => stream.controller.enqueue('First '))
    expect(screen.getByText('First')).toBeVisible()
    expect(screen.getByText('AI draft · Streaming')).toBeVisible()
    await act(async () => stream.controller.enqueue('second.\n\n   \n'))
    expect(screen.getByText('First second.').textContent).toBe('First second.')
    await act(async () => stream.controller.close())
    expect(await screen.findByText('AI study plan')).toBeVisible()
    expect(promptStreaming).toHaveBeenCalledWith(
      'Learn CSS Grid in 30 minutes',
      { signal: expect.any(AbortSignal) },
    )
    expect(forkDestroy).toHaveBeenCalledOnce()
    expect(stream.stream.locked).toBe(false)
  })
  it.each(['stop', 'escape', 'dismiss', 'unmount'])(
    'rejects late chunks after %s',
    async (action) => {
      const stream = controlledStream()
      const { forkDestroy, destroy } = nativeModel({ stream: stream.stream })
      const user = userEvent.setup()
      const { unmount } = render(<StreamingPromptExample accent="blue" />)
      await user.click(screen.getByRole('button', { name: 'Build plan' }))
      await act(async () => stream.controller.enqueue('Partial plan.'))
      if (action === 'stop')
        await user.click(screen.getByRole('button', { name: 'Stop' }))
      if (action === 'escape') await user.keyboard('{Escape}')
      if (action === 'dismiss') {
        await user.click(
          screen.getByRole('button', { name: 'Dismiss study plan' }),
        )
        expect(screen.getByRole('textbox')).toHaveFocus()
      }
      if (action === 'unmount') unmount()
      await act(async () => {
        stream.controller.enqueue('LATE CHUNK')
        stream.controller.close()
      })
      expect(screen.queryByText(/LATE CHUNK/)).not.toBeInTheDocument()
      if (action === 'stop' || action === 'escape') {
        expect(screen.getByText('Partial plan.')).toBeVisible()
        expect(screen.getByText('AI draft · Incomplete')).toBeVisible()
      } else
        expect(
          screen.queryByRole('region', { name: 'Study plan' }),
        ).not.toBeInTheDocument()
      expect(forkDestroy).toHaveBeenCalledOnce()
      unmount()
      expect(destroy).toHaveBeenCalledOnce()
    },
  )
  it('keeps partial text on stream failure and marks it incomplete', async () => {
    const stream = controlledStream()
    nativeModel({ stream: stream.stream })
    const user = userEvent.setup()
    render(<StreamingPromptExample accent="blue" />)
    await user.click(screen.getByRole('button', { name: 'Build plan' }))
    await act(async () =>
      stream.controller.enqueue('<strong>Partial plan</strong>'),
    )
    await act(async () => stream.controller.error(new Error('Stream failed')))
    expect(await screen.findByRole('alert')).toHaveTextContent('Stream failed')
    const output = screen.getByRole('region', { name: 'Study plan' })
    expect(
      within(output).getByText('<strong>Partial plan</strong>'),
    ).toBeVisible()
    expect(output.querySelector('strong')).toBeNull()
    expect(screen.getByText('AI draft · Incomplete')).toBeVisible()
  })
  it('handles an empty stream without claiming success', async () => {
    nativeModel({
      stream: new ReadableStream<string>({
        start(c) {
          c.close()
        },
      }),
    })
    const user = userEvent.setup()
    render(<StreamingPromptExample accent="blue" />)
    await user.click(screen.getByRole('button', { name: 'Build plan' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('empty plan')
    expect(screen.queryByText('AI study plan')).not.toBeInTheDocument()
  })
})
