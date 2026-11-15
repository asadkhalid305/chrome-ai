import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ProofreaderDemo, sampleReview } from './proofreader-demo'
import { AnnotatedReview } from './annotated-review'
import { correctionGroups } from './correction-ranges'
import type { ProofreaderResult, ProofreaderSession } from './proofreader-api'

const start = sampleReview.indexOf('recieved')
const exampleResult: ProofreaderResult = {
  correctedInput:
    'This fully corrected alternative must never replace the review.',
  corrections: [
    {
      startIndex: start,
      endIndex: start + 'recieved'.length,
      correction: 'received',
    },
  ],
}
function setup(
  operation: ProofreaderSession['proofread'] = async () => exampleResult,
  availability: Availability = 'available',
) {
  const proofread = vi.fn(operation)
  const destroy = vi.fn()
  const create = vi.fn(async () => ({ proofread, destroy }))
  vi.stubGlobal('Proofreader', {
    availability: async () => availability,
    create,
  })
  const view = render(<ProofreaderDemo accent="green" />)
  return { user: userEvent.setup(), create, proofread, destroy, ...view }
}
async function check(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole('button', { name: 'Check writing' }))
}
const mark = () =>
  screen.getByRole('button', { name: 'Suggestion for “recieved”' })
// jsdom has no top layer. Model the native show/hide visibility contract here;
// actual anchor placement and hover geometry are verified in desktop Chrome.
const popoverPrototype = HTMLElement.prototype
const originalShow = Object.getOwnPropertyDescriptor(
  popoverPrototype,
  'showPopover',
)
const originalHide = Object.getOwnPropertyDescriptor(
  popoverPrototype,
  'hidePopover',
)
beforeEach(() => {
  Object.defineProperty(popoverPrototype, 'showPopover', {
    configurable: true,
    value(this: HTMLElement) {
      this.style.display = 'block'
    },
  })
  Object.defineProperty(popoverPrototype, 'hidePopover', {
    configurable: true,
    value(this: HTMLElement) {
      this.style.display = 'none'
    },
  })
})
afterEach(() => {
  cleanup()
  if (originalShow)
    Object.defineProperty(popoverPrototype, 'showPopover', originalShow)
  else delete (popoverPrototype as Partial<HTMLElement>).showPopover
  if (originalHide)
    Object.defineProperty(popoverPrototype, 'hidePopover', originalHide)
  else delete (popoverPrototype as Partial<HTMLElement>).hidePopover
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

describe('review proofreading', () => {
  it('keeps a realistic review editable without creating on load', async () => {
    const { create, proofread } = setup()
    await act(async () => {})
    expect(screen.getByRole('textbox', { name: 'Your review' })).toHaveValue(
      sampleReview,
    )
    expect(create).not.toHaveBeenCalled()
    expect(proofread).not.toHaveBeenCalled()
  })
  it('marks the original source exactly and shows a correction on hover without any apply action', async () => {
    const { user, proofread } = setup()
    await check(user)
    await screen.findByLabelText('Checked review')
    expect(proofread).toHaveBeenCalledWith(sampleReview, {
      signal: expect.any(AbortSignal),
    })
    expect(screen.getByTestId('annotated-review').textContent).toBe(
      sampleReview,
    )
    expect(
      screen.queryByText(exampleResult.correctedInput),
    ).not.toBeInTheDocument()
    await user.hover(mark())
    expect(await screen.findByRole('tooltip')).toHaveTextContent('received')
    await user.click(mark())
    expect(screen.getByTestId('annotated-review').textContent).toBe(
      sampleReview,
    )
    expect(
      screen.queryByRole('button', { name: /apply|accept|fix/i }),
    ).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Edit review' }))
    expect(screen.getByRole('textbox')).toHaveValue(sampleReview)
    expect(screen.getByRole('textbox')).toHaveFocus()
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument()
  })
  it('opens by keyboard focus or tap and dismisses with Escape', async () => {
    const { user } = setup()
    await check(user)
    await screen.findByLabelText('Checked review')
    act(() => mark().focus())
    expect(screen.getByRole('tooltip')).toHaveTextContent('received')
    expect(mark()).toHaveAttribute(
      'aria-describedby',
      'proofreader-correction-tooltip',
    )
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument()
    await user.click(mark())
    expect(screen.getByRole('tooltip')).toBeVisible()
    await user.click(screen.getByRole('button', { name: 'Check writing' }))
    await screen.findByLabelText('Checked review')
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument()
  })
  it('keeps the hover box open while the pointer moves into it, and closes on leaving', async () => {
    const { user } = setup()
    await check(user)
    await screen.findByLabelText('Checked review')
    await user.hover(mark())
    const tooltip = screen.getByRole('tooltip')
    fireEvent.mouseLeave(mark())
    fireEvent.mouseEnter(tooltip)
    await new Promise((resolve) => setTimeout(resolve, 180))
    expect(screen.getByRole('tooltip')).toBeVisible()
    fireEvent.mouseLeave(tooltip)
    await waitFor(() =>
      expect(screen.queryByRole('tooltip')).not.toBeInTheDocument(),
    )
  })
  it.each(['cancel', 'escape', 'edit'])(
    'rejects late results after %s',
    async (action) => {
      let resolve!: (result: ProofreaderResult) => void
      const { user } = setup(
        () =>
          new Promise((yes) => {
            resolve = yes
          }),
      )
      await check(user)
      if (action === 'cancel')
        await user.click(screen.getByRole('button', { name: 'Cancel' }))
      if (action === 'escape') await user.keyboard('{Escape}')
      if (action === 'edit')
        await user.type(screen.getByRole('textbox'), ' Another thought.')
      await act(async () => resolve(exampleResult))
      expect(screen.queryByLabelText('Checked review')).not.toBeInTheDocument()
      expect(screen.getByRole('textbox')).toHaveValue(
        sampleReview + (action === 'edit' ? ' Another thought.' : ''),
      )
    },
  )
  it('unmounts active work and destroys its session, ignoring late results', async () => {
    let resolve!: (result: ProofreaderResult) => void
    const { user, unmount, destroy } = setup(
      () =>
        new Promise((yes) => {
          resolve = yes
        }),
    )
    await check(user)
    unmount()
    await act(async () => resolve(exampleResult))
    expect(destroy).toHaveBeenCalledOnce()
    expect(screen.queryByLabelText('Checked review')).not.toBeInTheDocument()
  })
  it('reuses the session after returning to edit and makes no automatic requests while typing', async () => {
    const { user, create, proofread } = setup()
    await check(user)
    await screen.findByLabelText('Checked review')
    await user.click(screen.getByRole('button', { name: 'Edit review' }))
    await user.type(screen.getByRole('textbox'), ' More detail.')
    expect(proofread).toHaveBeenCalledOnce()
    await check(user)
    await screen.findByLabelText('Checked review')
    expect(create).toHaveBeenCalledOnce()
    expect(proofread.mock.calls[1]?.[0]).toBe(sampleReview + ' More detail.')
  })
  it('reports no suggestions on a successful empty list without certifying correctness', async () => {
    const { user } = setup(async () => ({
      correctedInput: sampleReview,
      corrections: [],
    }))
    await check(user)
    expect(await screen.findByText('No suggestions found.')).toBeVisible()
    expect(screen.getByTestId('annotated-review').textContent).toBe(
      sampleReview,
    )
  })
  it('retains editable text on errors and allows retry', async () => {
    const operation = vi
      .fn()
      .mockRejectedValueOnce(new Error('Check failed'))
      .mockResolvedValueOnce(exampleResult)
    const { user } = setup(operation)
    await check(user)
    expect(await screen.findByRole('alert')).toHaveTextContent('Check failed')
    expect(screen.getByRole('textbox')).toHaveValue(sampleReview)
    await check(user)
    expect(await screen.findByLabelText('Checked review')).toBeVisible()
  })
  it.each(['downloadable', 'downloading'] as const)(
    'prepares explicitly while %s',
    async (availability) => {
      const { user, create } = setup(undefined, availability)
      await act(async () => {})
      expect(create).not.toHaveBeenCalled()
      await check(user)
      expect(await screen.findByLabelText('Checked review')).toBeVisible()
      expect(create).toHaveBeenCalledOnce()
    },
  )
  it('keeps manual writing available when proofreading is unavailable', async () => {
    const { user, create } = setup(undefined, 'unavailable')
    await act(async () => {})
    await user.clear(screen.getByRole('textbox'))
    await user.type(screen.getByRole('textbox'), 'My review.')
    expect(screen.getByRole('button', { name: 'Check writing' })).toBeDisabled()
    expect(create).not.toHaveBeenCalled()
  })
})

describe('annotation presentation', () => {
  it('groups overlapping corrections without duplicating text and keeps malicious output as text', async () => {
    const input = 'bad words, bad words.'
    const { groups } = correctionGroups(input, [
      { startIndex: 0, endIndex: 3, correction: '<img src=x>' },
      { startIndex: 0, endIndex: 9, correction: 'better words' },
    ])
    const user = userEvent.setup()
    render(<AnnotatedReview input={input} groups={groups} />)
    expect(screen.getByTestId('annotated-review').textContent).toBe(input)
    expect(screen.getAllByRole('button')).toHaveLength(1)
    await user.hover(screen.getByRole('button'))
    expect(screen.getByRole('tooltip')).toHaveTextContent('<img src=x>')
    expect(document.querySelector('img')).toBeNull()
  })
  it('displays insertion/deletion suggestions without inserting or deleting source characters', async () => {
    const input = 'Hello!'
    const { groups } = correctionGroups(input, [
      { startIndex: 0, endIndex: 0, correction: 'Hi ' },
      { startIndex: 5, endIndex: 6, correction: '' },
    ])
    const user = userEvent.setup()
    render(<AnnotatedReview input={input} groups={groups} />)
    expect(screen.getByTestId('annotated-review').textContent).toBe(input)
    await user.hover(
      screen.getByRole('button', { name: 'Suggested insertion' }),
    )
    expect(screen.getByRole('tooltip')).toHaveTextContent('Insert')
    expect(screen.getByRole('tooltip')).toHaveTextContent('Hi')
    await user.hover(screen.getByRole('button', { name: 'Suggestion for “!”' }))
    expect(screen.getByRole('tooltip')).toHaveTextContent('Remove this text')
    expect(screen.getByTestId('annotated-review').textContent).toBe(input)
  })
  it('reports invalid ranges instead of highlighting unrelated source', async () => {
    const { user } = setup(async () => ({
      correctedInput: 'unused',
      corrections: [
        { startIndex: 9999, endIndex: 10000, correction: 'invalid' },
      ],
    }))
    await check(user)
    expect(
      await screen.findByText('Some suggestions could not be displayed.'),
    ).toBeVisible()
    expect(screen.getByTestId('annotated-review').textContent).toBe(
      sampleReview,
    )
  })
})
