import {
  act,
  cleanup,
  fireEvent,
  render,
  renderHook,
  screen,
} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { WebmcpDeclarativeDemo } from './webmcp-declarative-demo'
import { useWebmcpDeclarative } from './use-webmcp-declarative'
import {
  webmcpDeclarativeApi,
  type ToolEventHandlers,
  type WebmcpDeclarativeAdapter,
} from './webmcp-declarative-api'
import { readRepairDetails, repairToolName } from './repair-request'

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})
function fakeAdapter(supported = true) {
  let handlers: ToolEventHandlers | undefined
  const unsubscribe = vi.fn()
  const adapter: WebmcpDeclarativeAdapter = {
    isSupported: () => supported,
    subscribeToolEvents(next) {
      handlers = next
      return unsubscribe
    },
  }
  return {
    adapter,
    unsubscribe,
    activate: (name = repairToolName) => handlers?.onActivated(name),
    cancel: (name = repairToolName) => handlers?.onCancel(name),
  }
}
function toolEvent(type: string, name = repairToolName) {
  const event = new Event(type)
  Object.defineProperty(event, 'toolName', { value: name })
  return event
}
// Simulate native agent fill with no React input/change events.
function fillAgent() {
  ;(
    screen.getByRole('textbox', { name: 'Your name' }) as HTMLInputElement
  ).value = 'Ada'
  ;(screen.getByRole('combobox', { name: 'Item' }) as HTMLSelectElement).value =
    'bicycle'
  ;(
    screen.getByRole('textbox', {
      name: 'What needs fixing?',
    }) as HTMLTextAreaElement
  ).value = 'The rear tire is flat.'
}
async function fillHuman(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByRole('textbox', { name: 'Your name' }), 'Grace')
  await user.selectOptions(screen.getByRole('combobox'), 'clothing')
  await user.type(
    screen.getByRole('textbox', { name: 'What needs fixing?' }),
    'A loose button on my coat.',
  )
}
function agentSubmit(form: HTMLElement) {
  const respondWith = vi.fn((promise: Promise<unknown>) => {
    void promise.catch(() => undefined)
  })
  const submit = new Event('submit', { bubbles: true, cancelable: true })
  Object.defineProperties(submit, {
    agentInvoked: { value: true },
    respondWith: { value: respondWith },
  })
  fireEvent(form, submit)
  return { submit, respondWith }
}

describe('declarative events', () => {
  it('uses document.modelContext on current Chrome and removes listeners', () => {
    const target = new EventTarget()
    const original = Object.getOwnPropertyDescriptor(document, 'modelContext')
    Object.defineProperty(document, 'modelContext', {
      configurable: true,
      value: target,
    })
    try {
      const handlers = { onActivated: vi.fn(), onCancel: vi.fn() }
      const unsubscribe = webmcpDeclarativeApi.subscribeToolEvents(handlers)
      target.dispatchEvent(toolEvent('toolactivated'))
      target.dispatchEvent(toolEvent('toolcancel'))
      expect(handlers.onActivated).toHaveBeenCalledWith(repairToolName)
      expect(handlers.onCancel).toHaveBeenCalledWith(repairToolName)
      unsubscribe()
      target.dispatchEvent(toolEvent('toolactivated'))
      expect(handlers.onActivated).toHaveBeenCalledOnce()
    } finally {
      if (original) Object.defineProperty(document, 'modelContext', original)
      else delete (document as { modelContext?: unknown }).modelContext
    }
  })
  it('supports the older window event target', () => {
    const handlers = { onActivated: vi.fn(), onCancel: vi.fn() }
    const unsubscribe = webmcpDeclarativeApi.subscribeToolEvents(handlers)
    window.dispatchEvent(toolEvent('toolactivated'))
    expect(handlers.onActivated).toHaveBeenCalledWith(repairToolName)
    unsubscribe()
    window.dispatchEvent(toolEvent('toolcancel'))
    expect(handlers.onCancel).not.toHaveBeenCalled()
  })
  it('filters other tools and cleans up its subscription', () => {
    const fake = fakeAdapter()
    const { result, unmount } = renderHook(() =>
      useWebmcpDeclarative(repairToolName, fake.adapter),
    )
    act(() => fake.activate('anotherTool'))
    expect(result.current.activity).toBe('idle')
    act(() => fake.activate())
    expect(result.current.activity).toBe('activated')
    act(() => fake.cancel('anotherTool'))
    expect(result.current.activity).toBe('activated')
    act(() => fake.cancel())
    expect(result.current.activity).toBe('canceled')
    unmount()
    expect(fake.unsubscribe).toHaveBeenCalledOnce()
  })
  it('keeps validation, success, reset, and capability separate', () => {
    const fake = fakeAdapter(false)
    const { result } = renderHook(() =>
      useWebmcpDeclarative(repairToolName, fake.adapter),
    )
    expect(result.current.support).toBe('unavailable')
    act(() => result.current.reportError('Invalid details'))
    expect(result.current.activity).toBe('error')
    act(() => result.current.reportSuccess('Added locally'))
    expect(result.current.error).toBeNull()
    expect(result.current.output).toBe('Added locally')
    act(() => result.current.reset())
    expect(result.current.activity).toBe('idle')
    expect(result.current.output).toBe('')
  })
})

describe('repair desk', () => {
  it('adds a human request to the visible local queue without requiring WebMCP', async () => {
    const user = userEvent.setup()
    render(<WebmcpDeclarativeDemo accent="yellow" />)
    await fillHuman(user)
    await user.click(screen.getByRole('button', { name: 'Add request' }))
    expect(
      await screen.findByRole('article', { name: 'Request R-001' }),
    ).toHaveTextContent('Clothing · Grace')
    expect(screen.getByRole('article')).toHaveTextContent(
      'A loose button on my coat.',
    )
    expect(screen.getByRole('article')).toHaveTextContent('Added by you')
  })
  it('exposes a semantic form/schema and always requires review', () => {
    render(<WebmcpDeclarativeDemo accent="yellow" />)
    const form = screen.getByRole('form', { name: 'Repair request' })
    expect(form).toHaveAttribute('toolname', repairToolName)
    expect(form).toHaveAttribute(
      'tooldescription',
      expect.stringContaining('a person must review'),
    )
    expect(form).not.toHaveAttribute('toolautosubmit')
    expect(screen.getByRole('textbox', { name: 'Your name' })).toHaveAttribute(
      'name',
      'name',
    )
    expect(
      screen.getByRole('textbox', { name: 'What needs fixing?' }),
    ).toHaveAttribute('maxlength', '1000')
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument()
  })
  it('retains agent-filled DOM values across activation and returns the same visible confirmation', async () => {
    const user = userEvent.setup()
    render(<WebmcpDeclarativeDemo accent="yellow" />)
    fillAgent()
    act(() => window.dispatchEvent(toolEvent('toolactivated')))
    expect(screen.getByText(/An assistant filled these details/)).toBeVisible()
    expect(screen.getByRole('textbox', { name: 'Your name' })).toHaveValue(
      'Ada',
    )
    expect(screen.queryByRole('article')).not.toBeInTheDocument()
    const form = screen.getByRole('form', { name: 'Repair request' })
    const { submit, respondWith } = agentSubmit(form)
    expect(submit.defaultPrevented).toBe(true)
    const output = await respondWith.mock.calls[0]![0]
    expect(screen.getByText(output as string)).toBeVisible()
    expect(screen.getByRole('article')).toHaveTextContent('Assistant-assisted')
    expect(screen.getByRole('article')).toHaveTextContent(
      'The rear tire is flat.',
    )
    await user.click(screen.getByRole('button', { name: 'Clear form' }))
    expect(screen.getByRole('textbox', { name: 'Your name' })).toHaveValue('')
    expect(screen.getByRole('article')).toBeVisible()
  })
  it('rejects agent-invalid options and returns validation without adding a request', async () => {
    render(<WebmcpDeclarativeDemo accent="yellow" />)
    fillAgent()
    const select = screen.getByRole('combobox') as HTMLSelectElement
    select.value = 'unknown'
    const { respondWith } = agentSubmit(
      screen.getByRole('form', { name: 'Repair request' }),
    )
    await expect(respondWith.mock.calls[0]![0]).rejects.toThrow(
      'Choose Bicycle or Clothing',
    )
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Choose Bicycle or Clothing',
    )
    expect(screen.queryByRole('article')).not.toBeInTheDocument()
  })
  it('validates whitespace and length in the same submit handler used by humans', () => {
    render(<WebmcpDeclarativeDemo accent="yellow" />)
    fillAgent()
    const input = screen.getByRole('textbox', {
      name: 'Your name',
    }) as HTMLInputElement
    input.value = '   '
    fireEvent.submit(screen.getByRole('form', { name: 'Repair request' }))
    expect(screen.getByRole('alert')).toHaveTextContent('Enter a name')
    input.value = 'x'.repeat(81)
    fireEvent.submit(screen.getByRole('form', { name: 'Repair request' }))
    expect(screen.queryByRole('article')).not.toBeInTheDocument()
  })
  it('resets pending agent fills without modifying the queue and cleans up on leaving', async () => {
    const user = userEvent.setup()
    const { unmount } = render(<WebmcpDeclarativeDemo accent="yellow" />)
    fillAgent()
    act(() => window.dispatchEvent(toolEvent('toolactivated')))
    await user.click(screen.getByRole('button', { name: 'Clear form' }))
    expect(screen.queryByText(/An assistant filled/)).not.toBeInTheDocument()
    expect(screen.queryByRole('article')).not.toBeInTheDocument()
    unmount()
    act(() => window.dispatchEvent(toolEvent('toolactivated')))
  })
  it('cancellation does not add a request, and ordinary editing remains available', async () => {
    const user = userEvent.setup()
    render(<WebmcpDeclarativeDemo accent="yellow" />)
    fillAgent()
    act(() => {
      window.dispatchEvent(toolEvent('toolactivated'))
      window.dispatchEvent(toolEvent('toolcancel'))
    })
    expect(screen.getByText(/Assistant fill canceled/)).toBeVisible()
    expect(screen.queryByRole('article')).not.toBeInTheDocument()
    await user.type(
      screen.getByRole('textbox', { name: 'What needs fixing?' }),
      ' Please inspect it.',
    )
    await user.click(screen.getByRole('button', { name: 'Add request' }))
    expect(screen.getByRole('article')).toHaveTextContent('Added by you')
  })
  it('escapes submitted text and assigns separate local ids to repeated submissions', async () => {
    const user = userEvent.setup()
    render(<WebmcpDeclarativeDemo accent="yellow" />)
    fillAgent()
    const text = screen.getByRole('textbox', {
      name: 'What needs fixing?',
    }) as HTMLTextAreaElement
    text.value = '<img src=x onerror=alert(1)>'
    await user.click(screen.getByRole('button', { name: 'Add request' }))
    await user.click(screen.getByRole('button', { name: 'Add request' }))
    expect(screen.getAllByRole('article')).toHaveLength(2)
    expect(
      screen.getByRole('article', { name: 'Request R-002' }),
    ).toHaveTextContent('<img src=x onerror=alert(1)>')
    expect(document.querySelector('img')).toBeNull()
  })
  it('rejects non-text form values and oversized details at the boundary', () => {
    const data = new FormData()
    data.set('name', new File(['x'], 'x'))
    data.set('item', 'bicycle')
    data.set('details', 'x')
    expect(() => readRepairDetails(data)).toThrow('Enter a name')
    data.set('name', 'Ada')
    data.set('details', 'x'.repeat(1001))
    expect(() => readRepairDetails(data)).toThrow('Describe the repair')
  })
})
