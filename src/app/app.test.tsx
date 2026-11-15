import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
  vi.resetModules()
  window.history.replaceState(null, '', '/')
})

// This suite exercises only the seven built-in-AI tabs and their fixed
// indices (e.g. "7. Proofreader" as the last tab). The separate WebMCP track
// defaults on and is read at module load, so force it off and re-import fresh
// to keep this suite's tab count and End/Home navigation deterministic.
async function renderApp() {
  vi.stubEnv('VITE_WEBMCP', 'false')
  vi.resetModules()
  const { App } = await import('./app')
  render(<App />)
}

describe('Chrome AI demo tabs', () => {
  it('shows one selected demo at a time', async () => {
    const user = userEvent.setup()
    await renderApp()

    expect(
      screen.getByRole('tab', { name: '1. Translator' }),
    ).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByRole('heading', { name: 'Translator' })).toBeVisible()
    expect(
      screen.queryByRole('heading', { name: 'Summarizer' }),
    ).not.toBeInTheDocument()

    await user.click(screen.getByRole('tab', { name: '3. Summarizer' }))

    expect(
      screen.getByRole('tab', { name: '3. Summarizer' }),
    ).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByRole('heading', { name: 'Summarizer' })).toBeVisible()
    expect(
      screen.queryByRole('heading', { name: 'Translator' }),
    ).not.toBeInTheDocument()
  })

  it('supports arrow, Home, and End keyboard navigation', async () => {
    const user = userEvent.setup()
    await renderApp()
    const translatorTab = screen.getByRole('tab', { name: '1. Translator' })

    translatorTab.focus()
    await user.keyboard('{ArrowRight}')
    expect(
      screen.getByRole('tab', { name: '2. Language Detector' }),
    ).toHaveFocus()
    expect(
      screen.getByRole('heading', { name: 'Language Detector' }),
    ).toBeVisible()

    await user.keyboard('{End}')
    expect(screen.getByRole('tab', { name: '7. Proofreader' })).toHaveFocus()
    expect(
      screen.getByRole('heading', { name: 'Proofreader' }),
    ).toBeVisible()

    await user.keyboard('{Home}')
    expect(translatorTab).toHaveFocus()
    expect(screen.getByRole('heading', { name: 'Translator' })).toBeVisible()
  })

  it('writes the selected tab to the hash so a refresh can restore it', async () => {
    const user = userEvent.setup()
    await renderApp()

    await user.click(screen.getByRole('tab', { name: '3. Summarizer' }))

    expect(window.location.hash).toBe('#playground/summarizer')
  })

  it('restores the tab named in the URL on load instead of the first tab', async () => {
    window.history.replaceState(null, '', '/#playground/prompt')

    await renderApp()

    expect(screen.getByRole('tab', { name: '4. Prompt' })).toHaveAttribute(
      'aria-selected',
      'true',
    )
    expect(screen.getByRole('heading', { name: 'Prompt' })).toBeVisible()
  })

  it('falls back to the default tab when the URL names an unknown or hidden tab', async () => {
    window.history.replaceState(null, '', '/#playground/does-not-exist')

    await renderApp()

    expect(
      screen.getByRole('tab', { name: '1. Translator' }),
    ).toHaveAttribute('aria-selected', 'true')
  })

  it('opens the standalone documentation and restores a deep-linked section', async () => {
    const user = userEvent.setup()
    await renderApp()

    await user.click(screen.getByRole('link', { name: /documentation/i }))

    expect(
      await screen.findByRole('heading', {
        name: 'Build useful AI experiences directly in Chrome',
      }),
    ).toBeVisible()
    expect(window.location.hash).toBe('#docs/overview')
    expect(
      screen.getByRole('navigation', { name: 'Documentation' }),
    ).toBeVisible()

    window.history.replaceState(null, '', '/#docs/prompt')
    window.dispatchEvent(new HashChangeEvent('hashchange'))

    expect(
      await screen.findByRole('heading', { name: 'Prompt', level: 1 }),
    ).toBeVisible()
    expect(
      screen.getByRole('link', { name: 'Prompt' }),
    ).toHaveAttribute('aria-current', 'page')
  })

  it('opens and closes the mobile navigation around a route change', async () => {
    const user = userEvent.setup()
    await renderApp()
    const openMenuButton = screen.getByRole('button', {
      name: 'Open navigation menu',
    })

    expect(openMenuButton).toHaveAttribute('aria-expanded', 'false')

    await user.click(openMenuButton)

    expect(
      screen.getByRole('button', { name: 'Close navigation menu' }),
    ).toHaveAttribute('aria-expanded', 'true')

    await user.click(screen.getByRole('link', { name: /documentation/i }))

    expect(
      await screen.findByRole('button', { name: 'Open navigation menu' }),
    ).toHaveAttribute('aria-expanded', 'false')
    expect(
      screen.getByRole('heading', {
        name: 'Build useful AI experiences directly in Chrome',
      }),
    ).toBeVisible()
  })

  it('maps documentation links to the playground accent cycle', async () => {
    window.history.replaceState(null, '', '/#docs/overview')
    await renderApp()

    expect(
      screen.getByRole('link', { name: 'Overview' }),
    ).toHaveClass('bg-brand-yellow')

    const expectedHoverAccents = [
      ['Browser requirements', 'red'],
      ['Choosing an API', 'green'],
      ['Translator', 'yellow'],
      ['Language Detector', 'red'],
      ['Summarizer', 'green'],
      ['Prompt', 'blue'],
      ['Writer', 'yellow'],
      ['Rewriter', 'red'],
      ['Proofreader', 'green'],
      ['WebMCP overview', 'blue'],
      ['Declarative API', 'yellow'],
      ['Imperative API', 'red'],
      ['Sources', 'blue'],
      ['Terminology', 'blue'],
    ] as const

    for (const [label, accent] of expectedHoverAccents) {
      expect(
        screen.getByRole('link', { name: label }),
      ).toHaveClass(`hover:border-brand-${accent}`)
    }
  })

  it('falls back to the documentation overview for an unknown docs section', async () => {
    window.history.replaceState(null, '', '/#docs/not-real')
    await renderApp()

    expect(
      screen.getByRole('heading', {
        name: 'Build useful AI experiences directly in Chrome',
      }),
    ).toBeVisible()
  })

  it('destroys the active demo session when switching tabs', async () => {
    const destroy = vi.fn()
    vi.stubGlobal('Translator', {
      availability: vi.fn().mockResolvedValue('available'),
      create: vi.fn().mockResolvedValue({
        translate: vi.fn().mockResolvedValue('Translated on device.'),
        destroy,
      }),
    })
    const user = userEvent.setup()
    await renderApp()

    await user.click(await screen.findByRole('button', { name: 'Translate' }))
    await screen.findByRole('heading', { name: 'Translated on device.' })
    await user.click(screen.getByRole('tab', { name: '3. Summarizer' }))

    await waitFor(() => expect(destroy).toHaveBeenCalledOnce())
  })
})

it('uses registry presentation metadata to keep practical views minimal', async () => {
  vi.stubEnv('VITE_REVEAL_CHROME', 'true')
  const user = userEvent.setup()
  await renderApp()
  const header = { name: 'Learn Chrome built-in AI one native API at a time.' }
  expect(screen.queryByRole('heading', header)).not.toBeInTheDocument()
  await user.click(screen.getByRole('tab', { name: '2. Language Detector' }))
  expect(screen.queryByRole('heading', header)).not.toBeInTheDocument()
  await user.click(screen.getByRole('tab', { name: '3. Summarizer' }))
  expect(screen.queryByRole('heading', header)).not.toBeInTheDocument()
  await user.click(screen.getByRole('tab', { name: '4. Prompt' }))
  expect(screen.queryByRole('heading', header)).not.toBeInTheDocument()
  await user.click(screen.getByRole('tab', { name: '5. Writer' }))
  expect(screen.queryByRole('heading', header)).not.toBeInTheDocument()
  await user.click(screen.getByRole('tab', { name: '6. Rewriter' }))
  expect(screen.queryByRole('heading', header)).not.toBeInTheDocument()
  await user.click(screen.getByRole('tab', { name: '7. Proofreader' }))
  expect(screen.queryByRole('heading', header)).not.toBeInTheDocument()
})
