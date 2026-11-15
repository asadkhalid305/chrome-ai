import { act, cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { discussionReplies, discussionText } from './discussion'
import { SummarizerDemo } from './summarizer-demo'

const summaryText =
  'Room B is confirmed for Saturday, two to four. The entrance and capacity remain unresolved.'
const summarizeDefault = async (_input: string): Promise<string> => summaryText
function setup(
  summarize = vi.fn(summarizeDefault),
  availability = 'available',
) {
  const destroy = vi.fn()
  const create = vi.fn(async () => ({ summarize, destroy }))
  vi.stubGlobal('Summarizer', {
    availability: async () => availability,
    create,
  })
  const view = render(<SummarizerDemo accent="green" />)
  return { user: userEvent.setup(), create, summarize, destroy, ...view }
}
const summary = () => screen.getByRole('region', { name: 'Discussion summary' })

async function reply(
  user: ReturnType<typeof userEvent.setup>,
  text = 'I can bring a sewing machine and help with the clothes repairs.',
) {
  await user.type(screen.getByRole('textbox', { name: 'Reply' }), text)
  await user.click(screen.getByRole('button', { name: 'Reply' }))
}

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('discussion catch-up', () => {
  it('keeps the original thread readable without preparing a model on load', async () => {
    const { create, summarize } = setup()
    await act(async () => {})
    expect(screen.getAllByRole('article')).toHaveLength(
      discussionReplies.length,
    )
    for (const message of discussionReplies)
      expect(screen.getByText(message.text)).toBeVisible()
    expect(create).not.toHaveBeenCalled()
    expect(summarize).not.toHaveBeenCalled()
    expect(screen.queryByText('Browser status:')).not.toBeInTheDocument()
    expect(
      screen.queryByRole('region', { name: 'Discussion summary' }),
    ).not.toBeInTheDocument()
  })
  it('summarizes the full thread snapshot and keeps all original replies visible', async () => {
    const { user, summarize } = setup()
    await user.click(await screen.findByRole('button', { name: 'Catch me up' }))
    expect(await screen.findByText(summaryText)).toBeVisible()
    expect(summarize).toHaveBeenCalledExactlyOnceWith(
      discussionText(discussionReplies),
      expect.objectContaining({
        context: expect.stringContaining(
          'distinguish proposals and unresolved questions',
        ),
        signal: expect.any(AbortSignal),
      }),
    )
    for (const message of discussionReplies)
      expect(screen.getByText(message.text)).toBeVisible()
    expect(
      within(summary()).getByText(
        `AI summary · ${discussionReplies.length} replies`,
      ),
    ).toBeVisible()
  })
  it('adds replies locally and marks a prior summary stale until explicit refresh', async () => {
    const { user, summarize, create } = setup()
    await user.click(await screen.findByRole('button', { name: 'Catch me up' }))
    await screen.findByText(summaryText)
    await reply(user)
    expect(screen.getByText('1 new reply since this summary')).toBeVisible()
    expect(screen.getByRole('textbox')).toHaveValue('')
    expect(screen.getByRole('textbox')).toHaveFocus()
    expect(summarize).toHaveBeenCalledOnce()
    await user.click(screen.getByRole('button', { name: 'Catch me up' }))
    expect(
      await within(summary()).findByText(
        `AI summary · ${discussionReplies.length + 1} replies`,
      ),
    ).toBeVisible()
    expect(summarize.mock.calls[1]?.[0]).toContain(
      'You: I can bring a sewing machine',
    )
    expect(
      screen.queryByText('1 new reply since this summary'),
    ).not.toBeInTheDocument()
    expect(create).toHaveBeenCalledOnce()
  })
  it('rejects an old snapshot when a reply is added during inference', async () => {
    let resolve!: (text: string) => void
    const summarize = vi.fn(summarizeDefault).mockImplementationOnce(
      () =>
        new Promise<string>((yes) => {
          resolve = yes
        }),
    )
    const { user } = setup(summarize)
    await user.click(await screen.findByRole('button', { name: 'Catch me up' }))
    await reply(
      user,
      'The caretaker confirmed that the side entrance will be open.',
    )
    await act(async () => resolve('STALE SNAPSHOT'))
    expect(screen.queryByText('STALE SNAPSHOT')).not.toBeInTheDocument()
    expect(
      screen.queryByRole('region', { name: 'Discussion summary' }),
    ).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Catch me up' }))
    expect(await screen.findByText(summaryText)).toBeVisible()
    expect(summarize.mock.calls[1]?.[0]).toContain('The caretaker confirmed')
  })
  it.each(['button', 'escape'])(
    'keeps the previous summary when a refresh is canceled by %s',
    async (method) => {
      let resolve!: (text: string) => void
      const summarize = vi
        .fn(summarizeDefault)
        .mockResolvedValueOnce(summaryText)
        .mockImplementationOnce(
          () =>
            new Promise<string>((yes) => {
              resolve = yes
            }),
        )
      const { user } = setup(summarize)
      await user.click(
        await screen.findByRole('button', { name: 'Catch me up' }),
      )
      await screen.findByText(summaryText)
      await reply(user)
      await user.click(screen.getByRole('button', { name: 'Catch me up' }))
      expect(screen.getByText(summaryText)).toBeVisible()
      if (method === 'button')
        await user.click(screen.getByRole('button', { name: 'Cancel' }))
      else await user.keyboard('{Escape}')
      await act(async () => resolve('CANCELED REFRESH'))
      expect(screen.queryByText('CANCELED REFRESH')).not.toBeInTheDocument()
      expect(screen.getByText(summaryText)).toBeVisible()
      expect(screen.getByText('1 new reply since this summary')).toBeVisible()
    },
  )
  it('dismisses a summary without a late refresh reopening it', async () => {
    let resolve!: (text: string) => void
    const summarize = vi
      .fn(summarizeDefault)
      .mockResolvedValueOnce(summaryText)
      .mockImplementationOnce(
        () =>
          new Promise<string>((yes) => {
            resolve = yes
          }),
      )
    const { user } = setup(summarize)
    await user.click(await screen.findByRole('button', { name: 'Catch me up' }))
    await screen.findByText(summaryText)
    await user.click(screen.getByRole('button', { name: 'Catch me up' }))
    await user.click(screen.getByRole('button', { name: 'Dismiss summary' }))
    expect(screen.getByRole('button', { name: 'Catch me up' })).toHaveFocus()
    await act(async () => resolve('DISMISSED SUMMARY'))
    expect(
      screen.queryByRole('region', { name: 'Discussion summary' }),
    ).not.toBeInTheDocument()
    expect(screen.getAllByRole('article')).toHaveLength(
      discussionReplies.length,
    )
  })
  it('retains the source on model error or empty output and supports retry', async () => {
    const summarize = vi
      .fn(summarizeDefault)
      .mockRejectedValueOnce(new Error('Model failed'))
      .mockResolvedValueOnce('   ')
    const { user } = setup(summarize)
    await user.click(await screen.findByRole('button', { name: 'Catch me up' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Model failed')
    await user.click(screen.getByRole('button', { name: 'Catch me up' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('empty summary')
    expect(screen.getAllByRole('article')).toHaveLength(
      discussionReplies.length,
    )
    await user.click(screen.getByRole('button', { name: 'Catch me up' }))
    expect(await screen.findByText(summaryText)).toBeVisible()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })
  it('renders model output as plain text', async () => {
    const text = '<img src=x onerror=alert(1)>'
    const { user } = setup(vi.fn(async () => text))
    await user.click(await screen.findByRole('button', { name: 'Catch me up' }))
    expect(await screen.findByText(text)).toBeVisible()
    expect(summary().querySelector('img')).toBeNull()
  })
  it('allows reading and local replies when inference is unavailable', async () => {
    const { user, create } = setup(undefined, 'unavailable')
    await act(async () => {})
    expect(screen.getByRole('button', { name: 'Catch me up' })).toBeDisabled()
    await reply(user, 'This reply is kept even without a model.')
    expect(
      screen.getByText('This reply is kept even without a model.'),
    ).toBeVisible()
    expect(create).not.toHaveBeenCalled()
  })
  it('destroys its session on unmount and rejects a late summary', async () => {
    let resolve!: (text: string) => void
    const summarize = vi.fn(
      () =>
        new Promise<string>((yes) => {
          resolve = yes
        }),
    )
    const { user, unmount, destroy } = setup(summarize)
    await user.click(await screen.findByRole('button', { name: 'Catch me up' }))
    unmount()
    await act(async () => resolve('ABANDONED SUMMARY'))
    expect(destroy).toHaveBeenCalledOnce()
    expect(screen.queryByText('ABANDONED SUMMARY')).not.toBeInTheDocument()
  })
})
