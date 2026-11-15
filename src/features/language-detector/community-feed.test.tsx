import {
  act,
  cleanup,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { communityPosts } from './community-posts'
import { LanguageDetectorDemo } from './language-detector-demo'
import type { DetectionResult } from './language-detector-api'

const german = [{ detectedLanguage: 'de', confidence: 0.99 }]
const english = [{ detectedLanguage: 'en', confidence: 0.99 }]

function setup(
  detect = vi.fn(async (_text: string): Promise<DetectionResult[]> => german),
  availability = 'available',
) {
  const destroy = vi.fn()
  const create = vi.fn(async () => ({ detect, destroy }))
  vi.stubGlobal('LanguageDetector', {
    availability: async () => availability,
    create,
  })
  const view = render(<LanguageDetectorDemo accent="red" />)
  return { user: userEvent.setup(), create, detect, destroy, ...view }
}
const lina = () => within(screen.getByRole('article', { name: 'Post by Lina' }))

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('local community feed', () => {
  it('renders original posts without preparing a model or inventing language labels', async () => {
    const { create, detect } = setup()
    await act(async () => {})
    expect(screen.getAllByRole('article')).toHaveLength(communityPosts.length)
    expect(screen.getAllByText('Unlabeled')).toHaveLength(communityPosts.length)
    expect(create).not.toHaveBeenCalled()
    expect(detect).not.toHaveBeenCalled()
    expect(screen.queryByText('Browser status:')).not.toBeInTheDocument()
  })
  it('labels each post through sequential native calls using one session', async () => {
    const { user, create, detect } = setup()
    await user.click(
      await screen.findByRole('button', { name: 'Detect languages' }),
    )
    await waitFor(() =>
      expect(screen.queryByText('Unlabeled')).not.toBeInTheDocument(),
    )
    expect(detect.mock.calls.map(([text]) => text)).toEqual(
      communityPosts.map((post) => post.text),
    )
    expect(create).toHaveBeenCalledOnce()
    expect(
      screen.getByRole('button', { name: 'Detect languages' }),
    ).toBeDisabled()
    expect(lina().getByText(communityPosts[0]!.text)).toHaveAttribute(
      'lang',
      'de',
    )
    await user.click(lina().getByText('German', { selector: 'summary' }))
    expect(lina().getByText('99.0%')).toBeVisible()
  })
  it('publishes locally and labels the submitted text without changing the post', async () => {
    const { user, detect } = setup(vi.fn(async () => english))
    const text =
      'Does anyone want to join a walk around the neighborhood tomorrow?'
    await user.type(screen.getByRole('textbox', { name: 'New post' }), text)
    await user.click(screen.getByRole('button', { name: 'Post' }))
    const post = within(screen.getByRole('article', { name: 'Post by You' }))
    expect(post.getByText(text)).toBeVisible()
    expect(
      await post.findByText('English', { selector: 'summary' }),
    ).toBeVisible()
    expect(detect).toHaveBeenCalledExactlyOnceWith(
      text,
      expect.objectContaining({ signal: expect.any(AbortSignal) }),
    )
    expect(screen.getByRole('textbox')).toHaveValue('')
    expect(screen.getByRole('textbox')).toHaveFocus()
  })
  it.each(['button', 'escape'])(
    'retains completed labels and rejects late labels after cancellation through %s',
    async (method) => {
      let resolve!: (results: DetectionResult[]) => void
      const detect = vi
        .fn(async (_text: string): Promise<DetectionResult[]> => german)
        .mockResolvedValueOnce(german)
        .mockImplementationOnce(
          () =>
            new Promise<DetectionResult[]>((yes) => {
              resolve = yes
            }),
        )
      const { user } = setup(detect)
      await user.click(
        await screen.findByRole('button', { name: 'Detect languages' }),
      )
      await waitFor(() => expect(detect).toHaveBeenCalledTimes(2))
      if (method === 'button')
        await user.click(screen.getByRole('button', { name: 'Cancel' }))
      else await user.keyboard('{Escape}')
      await act(async () => resolve(english))
      expect(lina().getByText('German', { selector: 'summary' })).toBeVisible()
      expect(screen.getAllByText('Unlabeled')).toHaveLength(
        communityPosts.length - 1,
      )
      expect(screen.queryByText('English')).not.toBeInTheDocument()
      await user.click(screen.getByRole('button', { name: 'Detect languages' }))
      await waitFor(() =>
        expect(screen.queryByText('Unlabeled')).not.toBeInTheDocument(),
      )
      expect(
        detect.mock.calls.filter(([text]) => text === communityPosts[0]!.text),
      ).toHaveLength(1)
    },
  )
  it('retains a local post on error and retries only unlabeled posts', async () => {
    const detect = vi
      .fn(async (_text: string): Promise<DetectionResult[]> => english)
      .mockRejectedValueOnce(new Error('Detector failed'))
    const { user } = setup(detect)
    await user.type(
      screen.getByRole('textbox'),
      'A message that remains on the local board.',
    )
    await user.click(screen.getByRole('button', { name: 'Post' }))
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Detector failed',
    )
    expect(
      screen.getByText('A message that remains on the local board.'),
    ).toBeVisible()
    await user.click(screen.getByRole('button', { name: 'Detect languages' }))
    expect(
      await within(
        screen.getByRole('article', { name: 'Post by You' }),
      ).findByText('English', { selector: 'summary' }),
    ).toBeVisible()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })
  it('keeps reading and local posting available without native support', async () => {
    const { user, create } = setup(undefined, 'unavailable')
    await act(async () => {})
    expect(
      screen.getByRole('button', { name: 'Detect languages' }),
    ).toBeDisabled()
    await user.type(
      screen.getByRole('textbox'),
      'This stays local even without a model.',
    )
    await user.click(screen.getByRole('button', { name: 'Post' }))
    expect(
      screen.getByText('This stays local even without a model.'),
    ).toBeVisible()
    expect(create).not.toHaveBeenCalled()
  })
  it('destroys the detector on unmount and ignores an unfinished label', async () => {
    let resolve!: (results: DetectionResult[]) => void
    const detect = vi.fn(
      () =>
        new Promise<DetectionResult[]>((yes) => {
          resolve = yes
        }),
    )
    const { user, unmount, destroy } = setup(detect)
    await user.click(
      await screen.findByRole('button', { name: 'Detect languages' }),
    )
    unmount()
    await act(async () => resolve(german))
    expect(destroy).toHaveBeenCalledOnce()
    expect(detect).toHaveBeenCalledOnce()
    expect(screen.queryByRole('article')).not.toBeInTheDocument()
  })
  it('does not let an uncertain label override the text language for assistive technology', async () => {
    const { user } = setup(
      vi.fn(async () => [{ detectedLanguage: 'es', confidence: 0.51 }]),
    )
    await user.click(
      await screen.findByRole('button', { name: 'Detect languages' }),
    )
    expect(
      await lina().findByText('Language uncertain', { selector: 'summary' }),
    ).toBeVisible()
    expect(lina().getByText(communityPosts[0]!.text)).not.toHaveAttribute(
      'lang',
    )
  })
})
