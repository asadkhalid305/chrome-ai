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
import { RewriterDemo, sampleMessage } from './rewriter-demo'
import {
  rewriterApi,
  rewriterOptions,
  type RewriteChange,
  type RewriterAdapter,
  type RewriterSession,
} from './rewriter-api'
import { useRewriter } from './use-rewriter'

function setup(
  operation: RewriterSession['rewrite'] = async () =>
    'Please send your notes by Monday 23 November.',
  availability: Availability = 'available',
) {
  const rewrite = vi.fn(operation)
  const sessions: {
    rewrite: typeof rewrite
    destroy: ReturnType<typeof vi.fn>
  }[] = []
  const create = vi.fn(async () => {
    const session = { rewrite, destroy: vi.fn() }
    sessions.push(session)
    return session
  })
  const probe = vi.fn(async () => availability)
  vi.stubGlobal('Rewriter', { availability: probe, create })
  const view = render(<RewriterDemo accent="red" />)
  return { user: userEvent.setup(), rewrite, create, probe, sessions, ...view }
}
const message = () => screen.getByRole('textbox', { name: 'Your message' })
async function run(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole('button', { name: 'Rewrite' }))
}
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('practical message rewriting', () => {
  it.each(['more-formal', 'more-casual', 'shorter', 'longer'] as const)(
    'uses matching native options for %s',
    async (change) => {
      const { probe, create } = setup()
      await rewriterApi.availability(change)
      await rewriterApi.create(change, vi.fn(), new AbortController().signal)
      expect(probe).toHaveBeenCalledWith(rewriterOptions(change))
      expect(create).toHaveBeenCalledWith(
        expect.objectContaining({
          ...rewriterOptions(change),
          monitor: expect.any(Function),
          signal: expect.any(AbortSignal),
        }),
      )
    },
  )
  it('does not prepare on mount or option changes, and probes the selected setting', async () => {
    const { user, create, rewrite, probe } = setup()
    await act(async () => {})
    await user.selectOptions(screen.getByRole('combobox'), 'shorter')
    expect(probe).toHaveBeenLastCalledWith(rewriterOptions('shorter'))
    expect(create).not.toHaveBeenCalled()
    expect(rewrite).not.toHaveBeenCalled()
    expect(screen.getByText('Experimental')).toBeVisible()
  })
  it('preserves the source until Apply, focuses it, and lets Undo restore it exactly', async () => {
    const { user, rewrite } = setup()
    await run(user)
    expect(
      await screen.findByRole('region', { name: 'Suggested message' }),
    ).toBeVisible()
    expect(message()).toHaveValue(sampleMessage)
    expect(rewrite).toHaveBeenCalledWith(sampleMessage, {
      context: expect.stringContaining('Keep the meaning'),
      signal: expect.any(AbortSignal),
    })
    await user.click(screen.getByRole('button', { name: 'Apply' }))
    expect(message()).toHaveValue(
      'Please send your notes by Monday 23 November.',
    )
    expect(message()).toHaveFocus()
    expect(
      screen.queryByRole('region', { name: 'Suggested message' }),
    ).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Undo' }))
    expect(message()).toHaveValue(sampleMessage)
    expect(message()).toHaveFocus()
  })
  it('removes Undo after manual editing so it cannot overwrite later edits', async () => {
    const { user } = setup()
    await run(user)
    await user.click(await screen.findByRole('button', { name: 'Apply' }))
    await user.type(message(), ' Thanks!')
    expect(
      screen.queryByRole('button', { name: 'Undo' }),
    ).not.toBeInTheDocument()
    expect(message()).toHaveValue(
      'Please send your notes by Monday 23 November. Thanks!',
    )
  })
  it('discards a suggestion and returns focus without changing the message', async () => {
    const { user } = setup()
    await run(user)
    await user.click(await screen.findByRole('button', { name: 'Discard' }))
    expect(message()).toHaveValue(sampleMessage)
    expect(screen.getByRole('button', { name: 'Rewrite' })).toHaveFocus()
  })
  it.each(['cancel', 'escape', 'message', 'setting'])(
    'rejects a late result after %s',
    async (action) => {
      let resolve!: (text: string) => void
      const { user, rewrite } = setup(
        () =>
          new Promise<string>((yes) => {
            resolve = yes
          }),
      )
      await run(user)
      if (action === 'cancel')
        await user.click(screen.getByRole('button', { name: 'Cancel' }))
      if (action === 'escape') await user.keyboard('{Escape}')
      if (action === 'message') await user.type(message(), ' One more detail.')
      if (action === 'setting')
        await user.selectOptions(screen.getByRole('combobox'), 'shorter')
      expect(rewrite.mock.calls[0]?.[1]?.signal?.aborted).toBe(true)
      await act(async () => resolve('LATE REWRITE'))
      expect(screen.queryByText('LATE REWRITE')).not.toBeInTheDocument()
      expect(message()).toHaveValue(
        sampleMessage + (action === 'message' ? ' One more detail.' : ''),
      )
    },
  )
  it('invalidates completed suggestions after either source or setting changes', async () => {
    const { user } = setup()
    await run(user)
    await screen.findByRole('button', { name: 'Apply' })
    await user.type(message(), ' Thanks again.')
    expect(
      screen.queryByRole('button', { name: 'Apply' }),
    ).not.toBeInTheDocument()
    await run(user)
    await screen.findByRole('button', { name: 'Apply' })
    await user.selectOptions(screen.getByRole('combobox'), 'longer')
    expect(
      screen.queryByRole('button', { name: 'Apply' }),
    ).not.toBeInTheDocument()
  })
  it('reuses one setting, destroys on a setting change, and creates lazily for the next setting', async () => {
    const { user, create, sessions } = setup()
    await run(user)
    await screen.findByRole('button', { name: 'Apply' })
    await run(user)
    await screen.findByRole('button', { name: 'Apply' })
    expect(create).toHaveBeenCalledOnce()
    await user.selectOptions(screen.getByRole('combobox'), 'shorter')
    expect(sessions[0]?.destroy).toHaveBeenCalledOnce()
    expect(create).toHaveBeenCalledOnce()
    await run(user)
    await screen.findByRole('button', { name: 'Apply' })
    expect(create).toHaveBeenLastCalledWith(
      expect.objectContaining({ length: 'shorter', tone: 'as-is' }),
    )
  })
  it('preserves source on native errors or empty output and permits retry', async () => {
    const operation = vi
      .fn()
      .mockRejectedValueOnce(new Error('Rewriting failed'))
      .mockResolvedValueOnce('  ')
      .mockResolvedValueOnce('  Valid rewrite.\n\n')
    const { user } = setup(operation)
    await run(user)
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Rewriting failed',
    )
    await run(user)
    expect(await screen.findByRole('alert')).toHaveTextContent('empty rewrite')
    await run(user)
    expect((await screen.findByText('Valid rewrite.')).textContent).toBe(
      'Valid rewrite.',
    )
    expect(message()).toHaveValue(sampleMessage)
  })
  it('renders model output as text and destroys the session on unmount', async () => {
    const { user, unmount, sessions } = setup(
      async () => '<b>Generated message</b>',
    )
    await run(user)
    expect(await screen.findByText('<b>Generated message</b>')).toBeVisible()
    expect(document.querySelector('b')).toBeNull()
    unmount()
    expect(sessions[0]?.destroy).toHaveBeenCalledOnce()
  })
  it('keeps manual editing and option changes usable if a setting is unavailable', async () => {
    const { user, create } = setup(undefined, 'unavailable')
    await act(async () => {})
    await user.clear(message())
    await user.type(message(), 'My own wording.')
    expect(message()).toHaveValue('My own wording.')
    expect(screen.getByRole('button', { name: 'Rewrite' })).toBeDisabled()
    await user.selectOptions(screen.getByRole('combobox'), 'shorter')
    expect(create).not.toHaveBeenCalled()
  })
  it('destroys preparation that resolves after the setting was replaced without using it', async () => {
    let finish!: (session: RewriterSession) => void
    const old = { rewrite: vi.fn(), destroy: vi.fn() }
    const next = {
      rewrite: vi.fn(async () => 'New setting result'),
      destroy: vi.fn(),
    }
    const adapter: RewriterAdapter = {
      availability: vi.fn(async (): Promise<Availability> => 'available'),
      create: vi
        .fn()
        .mockImplementationOnce(
          () =>
            new Promise<RewriterSession>((yes) => {
              finish = yes
            }),
        )
        .mockResolvedValueOnce(next),
    }
    const { result, rerender, unmount } = renderHook(
      ({ change }: { change: RewriteChange }) => useRewriter(change, adapter),
      { initialProps: { change: 'more-formal' as RewriteChange } },
    )
    await waitFor(() => expect(result.current.capability).toBe('ready'))
    let pending!: Promise<void>
    act(() => {
      pending = result.current.rewrite('Old source')
    })
    rerender({ change: 'shorter' })
    await act(async () => {
      finish(old)
      await pending
    })
    expect(old.destroy).toHaveBeenCalledOnce()
    expect(old.rewrite).not.toHaveBeenCalled()
    await act(async () => {
      await result.current.rewrite('New source')
    })
    expect(result.current.output).toBe('New setting result')
    expect(adapter.availability).toHaveBeenLastCalledWith('shorter')
    unmount()
    expect(next.destroy).toHaveBeenCalledOnce()
  })
})
