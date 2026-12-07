import {
  cleanup,
  render,
  screen,
} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { RewriterPlayground } from './rewriter-playground'
import {
  rewriterApi,
} from './rewriter-api'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('Rewriter demo', () => {
  it('passes the selected immutable change to the native API', async () => {
    const create = vi.fn().mockResolvedValue({
      rewrite: vi.fn(),
      destroy: vi.fn(),
    })
    vi.stubGlobal('Rewriter', {
      availability: vi.fn().mockResolvedValue('available'),
      create,
    })

    await rewriterApi.create('shorter', vi.fn())

    expect(create).toHaveBeenCalledWith(
      expect.objectContaining({ tone: 'as-is', length: 'shorter' }),
    )
  })


  it('preserves the original while showing a separate rewrite', async () => {
    vi.stubGlobal('Rewriter', {
      availability: vi.fn().mockResolvedValue('available'),
      create: vi.fn().mockResolvedValue({
        rewrite: vi.fn().mockResolvedValue('Please join our workshop next week.'),
        destroy: vi.fn(),
      }),
    })
    const user = userEvent.setup()
    render(<RewriterPlayground accent="red" />)
    const original = screen.getByRole('textbox', { name: 'Original text' })
    const originalValue = (original as HTMLTextAreaElement).value

    await user.click(
      await screen.findByRole('button', { name: 'Rewrite separately' }),
    )

    expect(original).toHaveValue(originalValue)
    expect(
      await screen.findByText('Please join our workshop next week.'),
    ).toBeVisible()
  })

  it('shows a native error separately from browser unavailability', async () => {
    vi.stubGlobal('Rewriter', {
      availability: vi.fn().mockResolvedValue('available'),
      create: vi.fn().mockRejectedValue(new Error('Trial access was rejected.')),
    })
    const user = userEvent.setup()
    render(<RewriterPlayground accent="red" />)

    await user.click(
      await screen.findByRole('button', { name: 'Rewrite separately' }),
    )

    expect(await screen.findByText('Trial access was rejected.')).toBeVisible()
  })

  it('lets the user join an in-progress model download', async () => {
    vi.stubGlobal('Rewriter', {
      availability: vi.fn().mockResolvedValue('downloading'),
      create: vi.fn().mockResolvedValue({
        rewrite: vi.fn().mockResolvedValue('Prepared rewrite.'),
        destroy: vi.fn(),
      }),
    })
    const user = userEvent.setup()
    render(<RewriterPlayground accent="red" />)

    const action = await screen.findByRole('button', {
      name: 'Download model and rewrite',
    })
    expect(action).toBeEnabled()
    await user.click(action)

    expect(await screen.findByText('Prepared rewrite.')).toBeVisible()
  })

})
