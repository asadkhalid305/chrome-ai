import {
  act,
  cleanup,
  render,
  renderHook,
  screen,
  waitFor,
} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { SummarizerDemo } from './summarizer-demo'
import {
  summarizerApi,
  type SummarizerAdapter,
  type SummarizerSession,
} from './summarizer-api'
import { useSummarizer } from './use-summarizer'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('Summarizer demo', () => {
  it('checks availability with the demo options', async () => {
    const availability = vi.fn().mockResolvedValue('available')
    vi.stubGlobal('Summarizer', { availability, create: vi.fn() })

    await expect(summarizerApi.availability()).resolves.toBe('available')
    expect(availability).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'key-points', format: 'plain-text' }),
    )
  })

  it('creates the same language and summary configuration that availability checks', async () => {
    const create = vi
      .fn()
      .mockResolvedValue({ summarize: vi.fn(), destroy: vi.fn() })
    vi.stubGlobal('Summarizer', { availability: vi.fn(), create })
    const controller = new AbortController()
    await summarizerApi.create(vi.fn(), controller.signal)
    expect(create).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'key-points',
        format: 'plain-text',
        length: 'short',
        expectedInputLanguages: ['en'],
        expectedContextLanguages: ['en'],
        outputLanguage: 'en',
        signal: controller.signal,
        monitor: expect.any(Function),
      }),
    )
  })

  it('reuses and destroys its task session', async () => {
    const session: SummarizerSession = {
      summarize: vi.fn().mockResolvedValue('• Local model\n• Explicit cleanup'),
      destroy: vi.fn(),
    }
    const adapter: SummarizerAdapter = {
      availability: vi.fn().mockResolvedValue('available'),
      create: vi.fn().mockResolvedValue(session),
    }
    const { result, unmount } = renderHook(() => useSummarizer(adapter))

    await waitFor(() => expect(result.current.capability).toBe('ready'))
    await act(() => result.current.summarize('A sufficiently long article.'))
    await act(() => result.current.summarize('A second article.'))

    expect(adapter.create).toHaveBeenCalledOnce()
    expect(session.summarize).toHaveBeenCalledTimes(2)
    unmount()
    expect(session.destroy).toHaveBeenCalledOnce()
  })

  it('creates one session when two requests race an in-progress download', async () => {
    let resolveCreation: (session: SummarizerSession) => void = () => undefined
    const session: SummarizerSession = {
      summarize: vi.fn().mockResolvedValue('• Shared session'),
      destroy: vi.fn(),
    }
    const adapter: SummarizerAdapter = {
      availability: vi.fn().mockResolvedValue('downloadable'),
      create: vi.fn(
        () =>
          new Promise<SummarizerSession>((resolve) => {
            resolveCreation = resolve
          }),
      ),
    }
    const { result, unmount } = renderHook(() => useSummarizer(adapter))

    await waitFor(() => expect(result.current.capability).toBe('downloadable'))
    let first: Promise<string | undefined>
    let second: Promise<string | undefined>
    act(() => {
      first = result.current.summarize('First article.')
      second = result.current.summarize('Second article.')
    })

    expect(adapter.create).toHaveBeenCalledOnce()
    await act(async () => {
      resolveCreation(session)
      await Promise.all([first!, second!])
    })

    // The second submit aborts the first request, so only the active run calls
    // the model. Both still share the one in-flight create.
    expect(session.summarize).toHaveBeenCalledTimes(1)
    expect(session.summarize).toHaveBeenCalledWith(
      'Second article.',
      expect.objectContaining({ signal: expect.any(AbortSignal) }),
    )
    expect(result.current.request).toBe('success')
    expect(result.current.output).toBe('• Shared session')
    unmount()
    expect(session.destroy).toHaveBeenCalledOnce()
  })

  it('cancels the active request after a double submit, not a superseded one', async () => {
    let resolveSummarize: (value: string) => void = () => undefined
    const session: SummarizerSession = {
      summarize: vi.fn(
        (_input, options) =>
          new Promise<string>((resolve, reject) => {
            resolveSummarize = resolve
            options?.signal?.addEventListener('abort', () => {
              reject(new DOMException('Aborted', 'AbortError'))
            })
          }),
      ),
      destroy: vi.fn(),
    }
    const adapter: SummarizerAdapter = {
      availability: vi.fn().mockResolvedValue('available'),
      create: vi.fn().mockResolvedValue(session),
    }
    const { result } = renderHook(() => useSummarizer(adapter))

    await waitFor(() => expect(result.current.capability).toBe('ready'))

    act(() => {
      void result.current.summarize('First article.')
      void result.current.summarize('Second article.')
    })

    await waitFor(() => expect(session.summarize).toHaveBeenCalledTimes(1))
    act(() => result.current.cancel())
    await waitFor(() => expect(result.current.request).toBe('canceled'))

    await act(async () => {
      resolveSummarize('Late result from a superseded run')
    })

    expect(result.current.request).toBe('canceled')
    expect(result.current.output).toBe('')
  })

  it('shows the plain-text summary through the form', async () => {
    vi.stubGlobal('Summarizer', {
      availability: vi.fn().mockResolvedValue('available'),
      create: vi.fn().mockResolvedValue({
        summarize: vi.fn().mockResolvedValue('Sessions must be cleaned up.'),
        destroy: vi.fn(),
      }),
    })
    const user = userEvent.setup()
    render(<SummarizerDemo accent="green" />)

    await user.click(await screen.findByRole('button', { name: 'Catch me up' }))

    expect(
      await screen.findByText('Sessions must be cleaned up.'),
    ).toBeVisible()
  })

  it('lets the user join an in-progress model download', async () => {
    vi.stubGlobal('Summarizer', {
      availability: vi.fn().mockResolvedValue('downloading'),
      create: vi.fn().mockResolvedValue({
        summarize: vi.fn().mockResolvedValue('Prepared summary.'),
        destroy: vi.fn(),
      }),
    })
    const user = userEvent.setup()
    render(<SummarizerDemo accent="green" />)

    const action = await screen.findByRole('button', {
      name: 'Catch me up',
    })
    expect(action).toBeEnabled()
    await user.click(action)

    expect(await screen.findByText('Prepared summary.')).toBeVisible()
  })
})
