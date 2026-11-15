import { act, cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { ProductComparison } from './product-comparison-example'
import {
  promptApi,
  promptModelOptions,
  type PromptQuestionSession,
} from './prompt-api'
import {
  comparisonContext,
  comparisonProducts,
  suggestedQuestions,
} from './product-comparison'

function setup(
  options: {
    answer?: (
      input: LanguageModelPrompt,
      options?: LanguageModelPromptOptions,
    ) => Promise<string>
    availability?: Availability
    clone?: () => Promise<PromptQuestionSession>
  } = {},
) {
  const prompt = vi.fn(
    options.answer ??
      (async () => 'Harbor Mini weighs 180 g, the lightest listed option.'),
  )
  const forkDestroy = vi.fn()
  const clone = vi.fn(
    options.clone ?? (async () => ({ prompt, destroy: forkDestroy })),
  )
  const destroy = vi.fn()
  const create = vi.fn(async () => ({ clone, destroy }))
  const availability = vi.fn(async () => options.availability ?? 'available')
  vi.stubGlobal('LanguageModel', { availability, create })
  const view = render(<ProductComparison accent="blue" />)
  return {
    user: userEvent.setup(),
    prompt,
    clone,
    forkDestroy,
    destroy,
    create,
    availability,
    ...view,
  }
}
async function ask(
  user: ReturnType<typeof userEvent.setup>,
  question = suggestedQuestions[0],
) {
  await user.clear(screen.getByRole('textbox'))
  await user.type(screen.getByRole('textbox'), question)
  await user.click(screen.getByRole('button', { name: 'Ask' }))
}
const answer = () => screen.getByRole('region', { name: 'Comparison answer' })
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('grounded product comparison', () => {
  it('checks and creates with matching language options and visible product facts in the system message', async () => {
    const create = vi.fn(async () => ({ clone: vi.fn(), destroy: vi.fn() }))
    const availability = vi.fn(async () => 'available')
    vi.stubGlobal('LanguageModel', { create, availability })
    await promptApi.availability()
    const controller = new AbortController()
    await promptApi.create(vi.fn(), controller.signal)
    expect(availability).toHaveBeenCalledWith(promptModelOptions)
    expect(create).toHaveBeenCalledWith(
      expect.objectContaining({
        ...promptModelOptions,
        signal: controller.signal,
        monitor: expect.any(Function),
        initialPrompts: [
          expect.objectContaining({
            role: 'system',
            content: expect.stringContaining(comparisonContext),
          }),
        ],
      }),
    )
  })
  it('shows every source fact without model creation, and suggestions only fill the question', async () => {
    const { user, create, prompt } = setup()
    for (const product of comparisonProducts) {
      const card = screen.getByRole('article', { name: product.name })
      for (const fact of product.facts)
        expect(within(card).getAllByText(fact.value)[0]).toBeVisible()
    }
    await user.click(
      screen.getByRole('button', { name: suggestedQuestions[0] }),
    )
    expect(screen.getByRole('textbox')).toHaveValue(suggestedQuestions[0])
    expect(screen.getByRole('textbox')).toHaveFocus()
    expect(create).not.toHaveBeenCalled()
    expect(prompt).not.toHaveBeenCalled()
  })
  it('asks the exact trimmed question on a clone and reuses the untouched base', async () => {
    const { user, prompt, create, clone, forkDestroy, unmount, destroy } =
      setup()
    await ask(user, '  Which is lightest?  ')
    expect(
      await screen.findByRole('region', { name: 'Comparison answer' }),
    ).toBeVisible()
    expect(prompt).toHaveBeenCalledWith('Which is lightest?', {
      signal: expect.any(AbortSignal),
    })
    expect(clone).toHaveBeenCalledWith({ signal: expect.any(AbortSignal) })
    expect(within(answer()).getByRole('heading')).toHaveTextContent(
      'Which is lightest?',
    )
    await ask(user, 'Which has the longest battery?')
    await screen.findByRole('heading', {
      name: 'Which has the longest battery?',
    })
    expect(create).toHaveBeenCalledOnce()
    expect(clone).toHaveBeenCalledTimes(2)
    expect(forkDestroy).toHaveBeenCalledTimes(2)
    unmount()
    expect(destroy).toHaveBeenCalledOnce()
  })
  it('keeps the answered question attached to its result while the draft changes', async () => {
    const { user } = setup()
    await ask(user)
    await screen.findByRole('region', { name: 'Comparison answer' })
    await user.clear(screen.getByRole('textbox'))
    await user.type(screen.getByRole('textbox'), 'Are any waterproof?')
    expect(within(answer()).getByRole('heading')).toHaveTextContent(
      suggestedQuestions[0],
    )
  })
  it.each(['button', 'escape'])(
    'cancels by %s and ignores a late response while retaining the prior answer',
    async (method) => {
      let resolve!: (text: string) => void
      const operation = vi
        .fn()
        .mockResolvedValueOnce('PREVIOUS ANSWER')
        .mockImplementationOnce(
          () =>
            new Promise<string>((yes) => {
              resolve = yes
            }),
        )
      const { user, forkDestroy, prompt } = setup({ answer: operation })
      await ask(user)
      await screen.findByText('PREVIOUS ANSWER')
      await ask(user, 'Which has a cable?')
      const signal = prompt.mock.calls[1]?.[1]?.signal
      if (method === 'button')
        await user.click(screen.getByRole('button', { name: 'Cancel' }))
      else await user.keyboard('{Escape}')
      expect(signal?.aborted).toBe(true)
      await act(async () => resolve('LATE ANSWER'))
      expect(screen.queryByText('LATE ANSWER')).not.toBeInTheDocument()
      expect(screen.getByText('PREVIOUS ANSWER')).toBeVisible()
      expect(forkDestroy).toHaveBeenCalledTimes(2)
    },
  )
  it('dismisses an answer during refresh, returns focus, and rejects late reopening', async () => {
    let resolve!: (text: string) => void
    const operation = vi
      .fn()
      .mockResolvedValueOnce('PREVIOUS ANSWER')
      .mockImplementationOnce(
        () =>
          new Promise<string>((yes) => {
            resolve = yes
          }),
      )
    const { user } = setup({ answer: operation })
    await ask(user)
    await screen.findByText('PREVIOUS ANSWER')
    await ask(user, 'Another question?')
    await user.click(screen.getByRole('button', { name: 'Dismiss answer' }))
    expect(screen.getByRole('textbox')).toHaveFocus()
    await act(async () => resolve('DISMISSED ANSWER'))
    expect(
      screen.queryByRole('region', { name: 'Comparison answer' }),
    ).not.toBeInTheDocument()
  })
  it('destroys a clone that finishes after unmount without prompting it', async () => {
    let resolve!: (session: PromptQuestionSession) => void
    const { user, unmount, destroy } = setup({
      clone: () =>
        new Promise((yes) => {
          resolve = yes
        }),
    })
    await ask(user)
    unmount()
    const fork = { prompt: vi.fn(), destroy: vi.fn() }
    await act(async () => resolve(fork))
    expect(fork.prompt).not.toHaveBeenCalled()
    expect(fork.destroy).toHaveBeenCalledOnce()
    expect(destroy).toHaveBeenCalledOnce()
  })
  it('aborts on unmount and destroys a running clone when the native promise settles', async () => {
    let resolve!: (text: string) => void
    const { user, unmount, prompt, forkDestroy, destroy } = setup({
      answer: () =>
        new Promise((yes) => {
          resolve = yes
        }),
    })
    await ask(user)
    unmount()
    expect(prompt.mock.calls[0]?.[1]?.signal?.aborted).toBe(true)
    expect(destroy).toHaveBeenCalledOnce()
    await act(async () => resolve('UNMOUNTED'))
    expect(forkDestroy).toHaveBeenCalledOnce()
  })
  it('retains the source on error or empty output and permits retry', async () => {
    const operation = vi
      .fn()
      .mockRejectedValueOnce(new Error('Inference failed'))
      .mockResolvedValueOnce('  ')
      .mockResolvedValueOnce('Retry answer')
    const { user, forkDestroy } = setup({ answer: operation })
    await ask(user)
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Inference failed',
    )
    await ask(user)
    expect(await screen.findByRole('alert')).toHaveTextContent('empty answer')
    await ask(user)
    expect(await screen.findByText('Retry answer')).toBeVisible()
    expect(screen.getAllByRole('article')).toHaveLength(3)
    expect(forkDestroy).toHaveBeenCalledTimes(3)
  })
  it('renders generated markup as text', async () => {
    const { user } = setup({
      answer: async () => '<img src=x onerror=alert(1)>',
    })
    await ask(user)
    expect(
      await screen.findByText('<img src=x onerror=alert(1)>'),
    ).toBeVisible()
    expect(answer().querySelector('img')).toBeNull()
  })
  it.each(['downloadable', 'downloading'] as const)(
    'prepares only on Ask when %s',
    async (availability) => {
      const { user, create } = setup({ availability })
      await act(async () => {})
      expect(create).not.toHaveBeenCalled()
      await ask(user)
      expect(
        await screen.findByRole('region', { name: 'Comparison answer' }),
      ).toBeVisible()
      expect(create).toHaveBeenCalledOnce()
    },
  )
  it('leaves the comparison readable without a supported model', async () => {
    const { user, create } = setup({ availability: 'unavailable' })
    await user.type(screen.getByRole('textbox'), 'What is lightest?')
    expect(screen.getByRole('button', { name: 'Ask' })).toBeDisabled()
    expect(screen.getAllByRole('article')).toHaveLength(3)
    expect(create).not.toHaveBeenCalled()
  })
  it('does not submit blank questions', async () => {
    const { user, create } = setup()
    await user.type(screen.getByRole('textbox'), '   ')
    expect(screen.getByRole('button', { name: 'Ask' })).toBeDisabled()
    expect(create).not.toHaveBeenCalled()
  })
})
