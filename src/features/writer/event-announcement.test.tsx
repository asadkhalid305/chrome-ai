import { act, cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { WriterDemo } from './writer-demo'
import {
  announcementTask,
  eventContext,
  sampleEvent,
} from './event-announcement'
import { writerApi, writerOptions, type WriterSession } from './writer-api'

function setup(
  operation: WriterSession['write'] = async () =>
    'Join our repair café in Room B.',
  capability: Availability = 'available',
) {
  const write = vi.fn(operation)
  const destroy = vi.fn()
  const create = vi.fn(async () => ({ write, destroy }))
  const availability = vi.fn(async () => capability)
  vi.stubGlobal('Writer', { availability, create })
  const view = render(<WriterDemo accent="yellow" />)
  return {
    user: userEvent.setup(),
    create,
    availability,
    write,
    destroy,
    ...view,
  }
}
const editor = () => screen.getByRole('textbox', { name: 'Your announcement' })
async function generate(user: ReturnType<typeof userEvent.setup>) {
  await user.click(
    await screen.findByRole('button', { name: 'Draft announcement' }),
  )
}
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('event announcement editor', () => {
  it('uses matching native options and keeps creation user-activated', async () => {
    const { create, availability } = setup()
    await act(async () => {})
    expect(availability).toHaveBeenCalledWith(writerOptions)
    expect(create).not.toHaveBeenCalled()
    await writerApi.create(vi.fn(), new AbortController().signal)
    expect(create).toHaveBeenCalledWith(
      expect.objectContaining({
        ...writerOptions,
        signal: expect.any(AbortSignal),
        monitor: expect.any(Function),
      }),
    )
  })
  it('sends the supplied facts as context and waits for Use draft before replacing the editor', async () => {
    const { user, write } = setup()
    await user.type(editor(), 'My original announcement.')
    await generate(user)
    await screen.findByRole('region', { name: 'Suggested announcement' })
    expect(write).toHaveBeenCalledWith(announcementTask, {
      context: eventContext(sampleEvent),
      signal: expect.any(AbortSignal),
    })
    expect(editor()).toHaveValue('My original announcement.')
    await user.click(screen.getByRole('button', { name: 'Use draft' }))
    expect(editor()).toHaveValue('Join our repair café in Room B.')
    expect(editor()).toHaveFocus()
    await user.type(editor(), ' Bring a friend.')
    expect(editor()).toHaveValue(
      'Join our repair café in Room B. Bring a friend.',
    )
    expect(
      screen.queryByRole('region', { name: 'Suggested announcement' }),
    ).not.toBeInTheDocument()
  })
  it('does not overwrite edits made while generation runs', async () => {
    let resolve!: (text: string) => void
    const { user } = setup(
      vi.fn(
        () =>
          new Promise<string>((yes) => {
            resolve = yes
          }),
      ),
    )
    await generate(user)
    await user.type(editor(), 'Written while waiting.')
    await act(async () => resolve('AI candidate'))
    expect(await screen.findByText('AI candidate')).toBeVisible()
    expect(editor()).toHaveValue('Written while waiting.')
  })
  it('reuses the writer for regeneration and discards suggestions without touching the draft', async () => {
    const { user, create } = setup()
    await user.type(editor(), 'Keep this text.')
    await generate(user)
    await user.click(await screen.findByRole('button', { name: 'Discard' }))
    expect(
      screen.getByRole('button', { name: 'Draft announcement' }),
    ).toHaveFocus()
    expect(editor()).toHaveValue('Keep this text.')
    await generate(user)
    await screen.findByRole('button', { name: 'Use draft' })
    expect(create).toHaveBeenCalledOnce()
  })
  it.each(['button', 'escape', 'details'])(
    'rejects a late result after cancellation through %s',
    async (action) => {
      let resolve!: (text: string) => void
      const { user, write } = setup(
        vi.fn(
          () =>
            new Promise<string>((yes) => {
              resolve = yes
            }),
        ),
      )
      await user.type(editor(), 'My announcement')
      await generate(user)
      if (action === 'button')
        await user.click(screen.getByRole('button', { name: 'Cancel' }))
      if (action === 'escape') await user.keyboard('{Escape}')
      if (action === 'details')
        await user.type(
          screen.getByRole('textbox', { name: 'Where' }),
          ', upstairs',
        )
      expect(write.mock.calls[0]?.[1]?.signal?.aborted).toBe(true)
      await act(async () => resolve('OUTDATED ANNOUNCEMENT'))
      expect(
        screen.queryByText('OUTDATED ANNOUNCEMENT'),
      ).not.toBeInTheDocument()
      expect(editor()).toHaveValue('My announcement')
    },
  )
  it('clears a completed suggestion when event facts change but preserves an applied draft', async () => {
    const { user } = setup()
    await generate(user)
    await user.click(await screen.findByRole('button', { name: 'Use draft' }))
    await generate(user)
    await screen.findByRole('button', { name: 'Use draft' })
    await user.type(screen.getByRole('textbox', { name: 'When' }), ' sharp')
    expect(
      screen.queryByRole('button', { name: 'Use draft' }),
    ).not.toBeInTheDocument()
    expect(editor()).toHaveValue('Join our repair café in Room B.')
  })
  it('keeps the editor and facts after errors or empty output and supports retry', async () => {
    const write = vi
      .fn()
      .mockRejectedValueOnce(new Error('Writer failed'))
      .mockResolvedValueOnce(' \n ')
      .mockResolvedValueOnce('  Retry draft.\n\n')
    const { user } = setup(write)
    await user.type(editor(), 'Keep this.')
    await generate(user)
    expect(await screen.findByRole('alert')).toHaveTextContent('Writer failed')
    await generate(user)
    expect(await screen.findByRole('alert')).toHaveTextContent('empty draft')
    await generate(user)
    expect(await screen.findByText('Retry draft.')).toBeVisible()
    expect(editor()).toHaveValue('Keep this.')
    expect(screen.getByRole('textbox', { name: 'Event name' })).toHaveValue(
      sampleEvent.name,
    )
  })
  it('keeps manual editing available when the API is unavailable', async () => {
    const { user, create } = setup(undefined, 'unavailable')
    await act(async () => {})
    expect(
      screen.getByRole('button', { name: 'Draft announcement' }),
    ).toBeDisabled()
    await user.type(editor(), 'A manually written announcement.')
    expect(editor()).toHaveValue('A manually written announcement.')
    expect(create).not.toHaveBeenCalled()
    expect(screen.getByText('Experimental')).toBeVisible()
  })
  it('requires the event name, time, and place before generation', async () => {
    const { user, write } = setup()
    await user.clear(screen.getByRole('textbox', { name: 'Event name' }))
    expect(
      screen.getByRole('button', { name: 'Draft announcement' }),
    ).toBeDisabled()
    expect(write).not.toHaveBeenCalled()
  })
  it('renders suggestions as text and destroys its session after unmount', async () => {
    const { user, unmount, destroy } = setup(
      vi.fn(async () => '<img src=x onerror=alert(1)>'),
    )
    await generate(user)
    expect(
      await screen.findByText('<img src=x onerror=alert(1)>'),
    ).toBeVisible()
    expect(document.querySelector('img')).toBeNull()
    unmount()
    expect(destroy).toHaveBeenCalledOnce()
  })
  it('rejects late results on unmount', async () => {
    let resolve!: (text: string) => void
    const { user, unmount, destroy } = setup(
      vi.fn(
        () =>
          new Promise<string>((yes) => {
            resolve = yes
          }),
      ),
    )
    await generate(user)
    unmount()
    await act(async () => resolve('UNMOUNTED DRAFT'))
    expect(destroy).toHaveBeenCalledOnce()
    expect(screen.queryByText('UNMOUNTED DRAFT')).not.toBeInTheDocument()
  })
})
