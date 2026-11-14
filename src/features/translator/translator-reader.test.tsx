import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { TranslatorDemo } from './translator-demo'
import { articleBlocks, sampleArticle } from './sample-article'
import type { TranslatorSession } from './translator-api'

const paragraph = (index = 0) =>
  document.querySelector<HTMLElement>(`[data-paragraph="${index}"]`)!
const original = sampleArticle.paragraphs[0]
const firstSentence = original.slice(0, original.indexOf('.') + 1)

function select(
  start: number,
  end: number,
  index = 0,
  backward = false,
  gesture = true,
) {
  const node = paragraph(index).firstChild!
  document
    .getSelection()!
    .setBaseAndExtent(
      node,
      backward ? end : start,
      node,
      backward ? start : end,
    )
  fireEvent(document, new Event('selectionchange'))
  if (gesture) fireEvent.pointerUp(paragraph(index))
}

async function settle() {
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

afterEach(() => {
  cleanup()
  document.getSelection()?.removeAllRanges()
  vi.unstubAllGlobals()
})

describe('minimal Translator reader', () => {
  it('shows a compact toolbar without preparing a model on load or unrelated clicks', async () => {
    const { user, create } = setup()
    await user.click(screen.getByRole('heading', { name: sampleArticle.title }))
    expect(create).not.toHaveBeenCalled()
    expect(screen.getAllByRole('button')).toHaveLength(1)
    expect(screen.getByRole('button', { name: 'Translate' })).toBeVisible()
    expect(screen.getByRole('combobox')).toHaveValue('en')
    expect(screen.getByRole('status')).toHaveClass('sr-only')
    expect(screen.queryByText('Browser status:')).not.toBeInTheDocument()
    expect(screen.queryByText('How it works')).not.toBeInTheDocument()
    expect(screen.queryByText(/Enable selection/)).not.toBeInTheDocument()
  })

  it.each([false, true])(
    'automatically translates the complete sentence (backward=%s)',
    async (backward) => {
      const { translate, create } = setup()
      await act(async () => {})
      select(3, 18, 0, backward)
      expect(create).toHaveBeenCalledOnce()
      expect(translate).not.toHaveBeenCalled()
      expect(paragraph().textContent).toBe(original)
      expect(screen.getByRole('article').closest('section')).toHaveClass(
        'cursor-progress',
      )
      await settle()
      expect(translate).toHaveBeenCalledExactlyOnceWith(
        firstSentence,
        expect.objectContaining({ signal: expect.any(AbortSignal) }),
      )
      expect(paragraph().textContent).toBe(
        'English: ' + firstSentence + original.slice(firstSentence.length),
      )
      expect(document.getSelection()!.toString()).toBe(
        'English: ' + firstSentence,
      )
      fireEvent(document, new Event('selectionchange'))
      await settle()
      expect(translate).toHaveBeenCalledOnce()
      document.getSelection()!.removeAllRanges()
      fireEvent(document, new Event('selectionchange'))
      expect(paragraph().textContent).toBe(original)
      expect(screen.getByRole('article').closest('section')).not.toHaveClass(
        'cursor-progress',
      )
    },
  )

  it('restores on Escape and silently ignores outside or cross-paragraph selections', async () => {
    const { translate } = setup()
    await act(async () => {})
    select(0, 20)
    await settle()
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(paragraph().textContent).toBe(original)
    document
      .getSelection()!
      .setBaseAndExtent(
        paragraph().firstChild!,
        0,
        paragraph(1).firstChild!,
        10,
      )
    fireEvent.pointerUp(paragraph())
    const title = screen.getByRole('heading', {
      name: sampleArticle.title,
    }).firstChild!
    document.getSelection()!.setBaseAndExtent(title, 0, title, 10)
    fireEvent.pointerUp(document)
    await settle()
    expect(translate).toHaveBeenCalledOnce()
    expect(
      screen.queryByText('Select text within one paragraph.'),
    ).not.toBeInTheDocument()
  })

  it('waits for pointer release and debounces changes', async () => {
    const { translate, create } = setup()
    await act(async () => {})
    fireEvent.pointerDown(paragraph())
    select(0, 10, 0, false, false)
    await settle()
    expect(create).not.toHaveBeenCalled()
    select(0, 20, 0, false, false)
    fireEvent.pointerUp(paragraph())
    await settle()
    expect(translate).toHaveBeenCalledExactlyOnceWith(
      firstSentence,
      expect.anything(),
    )
  })

  it('does not prepare or translate a canceled pointer selection', async () => {
    const { create, translate } = setup()
    await act(async () => {})
    fireEvent.pointerDown(paragraph())
    select(0, 10, 0, false, false)
    fireEvent.pointerCancel(paragraph())
    fireEvent(document, new Event('selectionchange'))
    await settle()
    expect(create).not.toHaveBeenCalled()
    expect(translate).not.toHaveBeenCalled()
    expect(document.getSelection()!.isCollapsed).toBe(true)
  })

  it('discards an in-flight preview when the pointer gesture is canceled', async () => {
    let resolve!: (value: string) => void
    const translate = vi.fn(
      () =>
        new Promise<string>((yes) => {
          resolve = yes
        }),
    )
    setup(translate)
    await act(async () => {})
    select(0, 10)
    await settle()
    fireEvent.pointerCancel(paragraph())
    fireEvent(document, new Event('selectionchange'))
    await act(async () => resolve('Abandoned preview'))
    expect(paragraph().textContent).toBe(original)
    expect(translate).toHaveBeenCalledOnce()
    expect(screen.queryByText('Abandoned preview')).not.toBeInTheDocument()
    expect(screen.getByRole('article').closest('section')).not.toHaveClass(
      'cursor-progress',
    )
  })

  it('prepares immediately on keyboard selection before the debounce', async () => {
    const { create, translate } = setup()
    await act(async () => {})
    select(5, 15, 0, false, false)
    expect(create).not.toHaveBeenCalled()
    fireEvent.keyUp(paragraph(), { key: 'ArrowRight', shiftKey: true })
    expect(create).toHaveBeenCalledOnce()
    await settle()
    expect(translate).toHaveBeenCalledWith(firstSentence, expect.anything())
  })

  it.each(['clear', 'language', 'article', 'unmount'] as const)(
    'discards a late sentence after %s',
    async (action) => {
      let resolve!: (value: string) => void
      const translate = vi
        .fn(async (text: string) => `English: ${text}`)
        .mockImplementationOnce(
          () =>
            new Promise<string>((yes) => {
              resolve = yes
            }),
        )
      const { user, unmount } = setup(translate)
      await act(async () => {})
      select(0, 10)
      await settle()
      if (action === 'clear') {
        document.getSelection()!.removeAllRanges()
        fireEvent(document, new Event('selectionchange'))
      } else if (action === 'language')
        await user.selectOptions(screen.getByRole('combobox'), 'fr')
      else if (action === 'article') {
        await user.click(screen.getByRole('button', { name: 'Translate' }))
        await screen.findByRole('button', { name: 'Revert' })
      } else unmount()
      await act(async () => resolve('STALE TRANSLATION'))
      expect(screen.queryByText('STALE TRANSLATION')).not.toBeInTheDocument()
      if (action !== 'unmount')
        expect(paragraph().textContent).toBe(
          action === 'article' ? `English: ${original}` : original,
        )
    },
  )

  it('translates every article block and pauses previews until Revert', async () => {
    const { user, translate, create } = setup()
    await user.click(await screen.findByRole('button', { name: 'Translate' }))
    const revert = await screen.findByRole('button', { name: 'Revert' })
    expect(translate.mock.calls.map(([text]) => text)).toEqual(articleBlocks)
    select(0, 10)
    await settle()
    expect(translate).toHaveBeenCalledTimes(articleBlocks.length)
    await user.click(revert)
    expect(translate).toHaveBeenCalledTimes(articleBlocks.length)
    expect(screen.getByRole('button', { name: 'Translate' })).toBeVisible()
    expect(paragraph().textContent).toBe(original)
    select(0, 10)
    await settle()
    expect(create).toHaveBeenCalledOnce()
    expect(translate).toHaveBeenLastCalledWith(firstSentence, expect.anything())
  })

  it.each(['button', 'escape'])(
    'commits atomically and cancels through %s',
    async (method) => {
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
      await user.click(await screen.findByRole('button', { name: 'Translate' }))
      expect(translate).toHaveBeenCalledTimes(2)
      expect(
        screen.getByRole('heading', { name: sampleArticle.title }),
      ).toBeVisible()
      if (method === 'button')
        await user.click(screen.getByRole('button', { name: 'Cancel' }))
      else fireEvent.keyDown(document, { key: 'Escape' })
      await act(async () => resolve('Late introduction'))
      expect(translate).toHaveBeenCalledTimes(2)
      expect(paragraph().textContent).toBe(original)
    },
  )

  it('retains German on an empty block or model failure and can retry', async () => {
    const translate = vi
      .fn(async (text: string) => `English: ${text}`)
      .mockResolvedValueOnce('   ')
      .mockRejectedValueOnce(new Error('Model failed'))
    const { user } = setup(translate)
    await user.click(await screen.findByRole('button', { name: 'Translate' }))
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'empty translation',
    )
    expect(paragraph().textContent).toBe(original)
    await user.click(screen.getByRole('button', { name: 'Translate' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Model failed')
    await user.click(screen.getByRole('button', { name: 'Translate' }))
    expect(await screen.findByRole('button', { name: 'Revert' })).toBeVisible()
  })

  it('keeps unsupported browsers readable', async () => {
    const { create } = setup(undefined, 'unavailable')
    await act(async () => {})
    expect(screen.getByRole('button', { name: 'Translate' })).toBeDisabled()
    select(0, 10)
    await settle()
    expect(create).not.toHaveBeenCalled()
    expect(paragraph().textContent).toBe(original)
  })

  it('keeps focus on the language selector without submitting on Enter', async () => {
    const { user, create } = setup()
    await user.selectOptions(screen.getByRole('combobox'), 'fr')
    expect(screen.getByRole('combobox')).toHaveFocus()
    await user.keyboard('{Enter}')
    expect(create).not.toHaveBeenCalled()
  })

  it('joins preparation when translating the article during sentence preparation', async () => {
    let resolve!: (session: TranslatorSession) => void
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
    await act(async () => {})
    select(0, 10)
    await user.click(screen.getByRole('button', { name: 'Translate' }))
    await act(async () => resolve({ translate, destroy: vi.fn() }))
    expect(await screen.findByRole('button', { name: 'Revert' })).toBeVisible()
    expect(create).toHaveBeenCalledOnce()
  })
})
