import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { TranslatorDemo } from './translator-demo'
import { articleBlocks, sampleArticle } from './sample-article'
import type { TranslatorSession } from './translator-api'

const paragraph = (index = 0) =>
  document.querySelector<HTMLElement>(`[data-paragraph="${index}"]`)!

function select(start: number, end: number, index = 0, backward = false) {
  const node = paragraph(index).firstChild!
  const selection = document.getSelection()!
  selection.setBaseAndExtent(
    node,
    backward ? end : start,
    node,
    backward ? start : end,
  )
  fireEvent(document, new Event('selectionchange'))
}

async function settleSelection() {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 450))
  })
}

function setup(
  translate = vi.fn(async (text: string) => `English: ${text}`),
  availability = 'available',
) {
  const destroy = vi.fn()
  const create = vi.fn(async () => ({ translate, destroy }))
  vi.stubGlobal('Translator', {
    availability: vi.fn(async () => availability),
    create,
  })
  const { unmount } = render(<TranslatorDemo accent="yellow" />)
  return { translate, create, destroy, unmount, user: userEvent.setup() }
}

async function enable(user: ReturnType<typeof userEvent.setup>) {
  await user.click(
    await screen.findByRole('button', { name: 'Enable selection translation' }),
  )
  await screen.findByRole('button', { name: 'Disable selection translation' })
}

afterEach(() => {
  cleanup()
  document.getSelection()?.removeAllRanges()
  vi.unstubAllGlobals()
})

describe('practical Translator reader', () => {
  it('does not prepare or infer on load or selection before enabling', async () => {
    const { create, translate } = setup()
    select(3, 15)
    await settleSelection()
    expect(create).not.toHaveBeenCalled()
    expect(translate).not.toHaveBeenCalled()
    expect(
      screen.getByRole('heading', { name: sampleArticle.title }),
    ).toBeVisible()
    expect(screen.getByText('Code path')).not.toBeVisible()
  })

  it.each([false, true])(
    'previews the exact selection and restores original text (backward=%s)',
    async (backward) => {
      const { user, translate, create } = setup()
      await enable(user)
      expect(translate).not.toHaveBeenCalled()
      const original = sampleArticle.paragraphs[0]
      select(3, 18, 0, backward)
      expect(translate).not.toHaveBeenCalled()
      expect(paragraph().textContent).toBe(original)
      await settleSelection()
      expect(translate).toHaveBeenCalledExactlyOnceWith(
        original.slice(3, 18),
        expect.objectContaining({ signal: expect.any(AbortSignal) }),
      )
      expect(paragraph().textContent).toBe(
        original.slice(0, 3) +
          'English: ' +
          original.slice(3, 18) +
          original.slice(18),
      )
      expect(document.getSelection()!.toString()).toBe(
        'English: ' + original.slice(3, 18),
      )
      fireEvent(document, new Event('selectionchange'))
      await settleSelection()
      expect(translate).toHaveBeenCalledOnce()
      expect(create).toHaveBeenCalledOnce()
      act(() => document.getSelection()!.removeAllRanges())
      fireEvent(document, new Event('selectionchange'))
      expect(paragraph().textContent).toBe(original)
    },
  )

  it('restores on Escape and rejects cross-paragraph or outside selections', async () => {
    const { user, translate } = setup()
    await enable(user)
    select(0, 20)
    await settleSelection()
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(paragraph().textContent).toBe(sampleArticle.paragraphs[0])
    document
      .getSelection()!
      .setBaseAndExtent(
        paragraph(0).firstChild!,
        0,
        paragraph(1).firstChild!,
        10,
      )
    fireEvent(document, new Event('selectionchange'))
    expect(screen.getByText('Select text within one paragraph.')).toBeVisible()
    const title = screen.getByRole('heading', {
      name: sampleArticle.title,
    }).firstChild!
    document.getSelection()!.setBaseAndExtent(title, 0, title, 10)
    fireEvent(document, new Event('selectionchange'))
    await settleSelection()
    expect(translate).toHaveBeenCalledOnce()
  })

  it('waits until dragging stops and debounces selection changes', async () => {
    const { user, translate } = setup()
    await enable(user)
    fireEvent.pointerDown(paragraph())
    select(0, 10)
    await settleSelection()
    expect(translate).not.toHaveBeenCalled()
    select(0, 20)
    fireEvent.pointerUp(paragraph())
    await settleSelection()
    expect(translate).toHaveBeenCalledExactlyOnceWith(
      sampleArticle.paragraphs[0].slice(0, 20),
      expect.anything(),
    )
  })

  it.each(['clear', 'disable', 'language', 'unmount'] as const)(
    'rejects a late preview after %s',
    async (action) => {
      let resolve!: (value: string) => void
      const translate = vi.fn(
        () =>
          new Promise<string>((yes) => {
            resolve = yes
          }),
      )
      const { user, unmount } = setup(translate)
      await enable(user)
      select(0, 10)
      await settleSelection()
      if (action === 'clear') {
        document.getSelection()!.removeAllRanges()
        fireEvent(document, new Event('selectionchange'))
      } else if (action === 'disable')
        await user.click(
          screen.getByRole('button', { name: 'Disable selection translation' }),
        )
      else if (action === 'language')
        await user.selectOptions(screen.getByRole('combobox'), 'fr')
      else unmount()
      await act(async () => resolve('STALE TRANSLATION'))
      expect(screen.queryByText('STALE TRANSLATION')).not.toBeInTheDocument()
      if (action !== 'unmount')
        expect(paragraph().textContent).toBe(sampleArticle.paragraphs[0])
    },
  )

  it('translates all blocks sequentially, retains them until Revert, and reuses the session', async () => {
    const { user, translate, create } = setup()
    await user.click(
      await screen.findByRole('button', { name: 'Translate article' }),
    )
    const revert = await screen.findByRole('button', {
      name: 'Revert to German',
    })
    expect(translate.mock.calls.map(([text]) => text)).toEqual(articleBlocks)
    expect(
      screen.getByRole('heading', { name: `English: ${sampleArticle.title}` }),
    ).toBeVisible()
    expect(paragraph().textContent).toBe(
      `English: ${sampleArticle.paragraphs[0]}`,
    )
    select(0, 10)
    await settleSelection()
    expect(translate).toHaveBeenCalledTimes(articleBlocks.length)
    await user.click(revert)
    expect(paragraph().textContent).toBe(sampleArticle.paragraphs[0])
    select(0, 10)
    await settleSelection()
    expect(create).toHaveBeenCalledOnce()
    expect(translate).toHaveBeenCalledTimes(articleBlocks.length + 1)
  })

  it('keeps the entire original article on failure and can retry', async () => {
    const translate = vi
      .fn(async (text: string) => `English: ${text}`)
      .mockRejectedValueOnce(new Error('Model failed'))
    const { user } = setup(translate)
    await user.click(
      await screen.findByRole('button', { name: 'Translate article' }),
    )
    expect(await screen.findByRole('alert')).toHaveTextContent('Model failed')
    expect(paragraph().textContent).toBe(sampleArticle.paragraphs[0])
    expect(
      screen.queryByRole('button', { name: 'Revert to German' }),
    ).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Translate article' }))
    expect(
      await screen.findByRole('button', { name: 'Revert to German' }),
    ).toBeVisible()
  })
})

describe('article request boundaries', () => {
  it('publishes no partial blocks and stops scheduling blocks after Cancel', async () => {
    let resolve!: (value: string) => void
    const translate = vi
      .fn(async (text: string) => text)
      .mockResolvedValueOnce('Translated title')
      .mockImplementationOnce(
        () =>
          new Promise<string>((yes) => {
            resolve = yes
          }),
      )
    const { user } = setup(translate)
    await user.click(
      await screen.findByRole('button', { name: 'Translate article' }),
    )
    expect(translate).toHaveBeenCalledTimes(2)
    expect(
      screen.getByRole('heading', { name: sampleArticle.title }),
    ).toBeVisible()
    expect(paragraph().textContent).toBe(sampleArticle.paragraphs[0])
    await user.click(screen.getByRole('button', { name: 'Cancel' }))
    await act(async () => resolve('A late translated title'))
    expect(translate).toHaveBeenCalledTimes(2)
    expect(
      screen.queryByText('A late translated title'),
    ).not.toBeInTheDocument()
    expect(paragraph().textContent).toBe(sampleArticle.paragraphs[0])
  })

  it('joins explicit preparation when Translate article is clicked during the download', async () => {
    let resolve!: (value: TranslatorSession) => void
    const translate = vi.fn(async (text: string) => `English: ${text}`)
    const create = vi.fn(
      () =>
        new Promise<TranslatorSession>((yes) => {
          resolve = yes
        }),
    )
    vi.stubGlobal('Translator', {
      availability: async () => 'downloadable',
      create,
    })
    render(<TranslatorDemo accent="yellow" />)
    const user = userEvent.setup()
    await user.click(
      await screen.findByRole('button', {
        name: 'Enable selection translation',
      }),
    )
    await user.click(screen.getByRole('button', { name: 'Translate article' }))
    await act(async () => resolve({ translate, destroy: vi.fn() }))
    expect(
      await screen.findByRole('button', { name: 'Revert to German' }),
    ).toBeVisible()
    expect(create).toHaveBeenCalledOnce()
    expect(
      screen.queryByRole('button', { name: 'Cancel' }),
    ).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Revert to German' }))
    expect(
      screen.getByRole('button', { name: 'Disable selection translation' }),
    ).toBeEnabled()
  })

  it('shows progress and can retry explicit preparation after an error', async () => {
    const create = vi
      .fn()
      .mockImplementationOnce(async (options: TranslatorCreateOptions) => {
        const monitor = new EventTarget()
        options.monitor?.(monitor as CreateMonitor)
        const progress = new Event('downloadprogress')
        Object.defineProperty(progress, 'loaded', { value: 0.5 })
        monitor.dispatchEvent(progress)
        throw new Error('Download interrupted')
      })
      .mockResolvedValue({ translate: vi.fn(), destroy: vi.fn() })
    vi.stubGlobal('Translator', {
      availability: async () => 'downloadable',
      create,
    })
    render(<TranslatorDemo accent="yellow" />)
    const user = userEvent.setup()
    await user.click(
      await screen.findByRole('button', {
        name: 'Enable selection translation',
      }),
    )
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Download interrupted',
    )
    await user.click(
      screen.getByRole('button', { name: 'Enable selection translation' }),
    )
    expect(
      await screen.findByRole('button', {
        name: 'Disable selection translation',
      }),
    ).toBeVisible()
    expect(create).toHaveBeenCalledTimes(2)
  })

  it('keeps unsupported browsers readable without enabling model actions', async () => {
    const { create } = setup(undefined, 'unavailable')
    await screen.findByText('Unavailable in this browser or on this device.')
    expect(
      screen.getByRole('button', { name: 'Translate article' }),
    ).toBeDisabled()
    expect(
      screen.getByRole('button', { name: 'Enable selection translation' }),
    ).toBeDisabled()
    expect(paragraph().textContent).toBe(sampleArticle.paragraphs[0])
    expect(create).not.toHaveBeenCalled()
  })
})

it('does not let a late selection replace the completed article', async () => {
  let resolve!: (value: string) => void
  const translate = vi
    .fn(async (text: string) => `English: ${text}`)
    .mockImplementationOnce(
      () =>
        new Promise<string>((yes) => {
          resolve = yes
        }),
    )
  const { user } = setup(translate)
  await enable(user)
  select(0, 10)
  await settleSelection()
  await user.click(screen.getByRole('button', { name: 'Translate article' }))
  await screen.findByRole('button', { name: 'Revert to German' })
  await act(async () => resolve('STALE PREVIEW'))
  expect(screen.queryByText('STALE PREVIEW')).not.toBeInTheDocument()
  expect(paragraph().textContent).toBe(
    `English: ${sampleArticle.paragraphs[0]}`,
  )
})

it('keeps focus on the target selector without submitting when Enter confirms the language', async () => {
  const { user, create } = setup()
  await user.selectOptions(screen.getByRole('combobox'), 'fr')
  expect(screen.getByRole('combobox')).toHaveFocus()
  expect(screen.getByRole('combobox')).toHaveValue('fr')
  await user.keyboard('{Enter}')
  expect(create).not.toHaveBeenCalled()
})

it('retains German when a block produces an empty translation', async () => {
  const translate = vi
    .fn(async (text: string) => `English: ${text}`)
    .mockResolvedValueOnce('Translated title')
    .mockResolvedValueOnce('   ')
  const { user } = setup(translate)
  await user.click(
    await screen.findByRole('button', { name: 'Translate article' }),
  )
  expect(await screen.findByRole('alert')).toHaveTextContent(
    'empty translation',
  )
  expect(
    screen.getByRole('heading', { name: sampleArticle.title }),
  ).toBeVisible()
  expect(paragraph().textContent).toBe(sampleArticle.paragraphs[0])
  expect(translate).toHaveBeenCalledTimes(2)
})
