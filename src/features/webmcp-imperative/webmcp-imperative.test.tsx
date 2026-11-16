import {
  act,
  cleanup,
  render,
  renderHook,
  screen,
  waitFor,
} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { StrictMode } from 'react'
import { useWebmcpImperative } from './use-webmcp-imperative'
import {
  webmcpImperativeApi,
  type WebmcpImperativeAdapter,
} from './webmcp-imperative-api'
import { WebmcpImperativeDemo } from './webmcp-imperative-demo'

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})
function fakeAdapter(supported = true) {
  const tools: WebmcpToolSpec[] = []
  const signals: AbortSignal[] = []
  const registerTool = vi.fn(
    async (tool: WebmcpToolSpec, signal: AbortSignal) => {
      tools.push(tool)
      signals.push(signal)
    },
  )
  const adapter: WebmcpImperativeAdapter = {
    isSupported: () => supported,
    registerTool,
  }
  return {
    adapter,
    registerTool,
    tools,
    signals,
    call: (name: string, input: unknown, signal?: AbortSignal) =>
      tools
        .find((tool) => tool.name === name)!
        .execute(input, signal ? { signal } : undefined),
  }
}
async function setup() {
  const fake = fakeAdapter()
  const hook = renderHook(() => useWebmcpImperative(fake.adapter))
  await waitFor(() => expect(hook.result.current.support).toBe('supported'))
  return { ...fake, ...hook }
}

describe('packing tools', () => {
  it('registers three explicit contracts once and unregisters all on cleanup', async () => {
    const fake = await setup()
    expect(fake.tools.map((tool) => tool.name)).toEqual([
      'listPackingItems',
      'addPackingItem',
      'setPackingItemPacked',
    ])
    expect(fake.tools[0]?.annotations).toEqual({
      readOnlyHint: true,
      untrustedContentHint: true,
    })
    expect(fake.tools[1]?.inputSchema).toMatchObject({
      required: ['name'],
      additionalProperties: false,
    })
    act(() => {
      fake.result.current.addFromPerson('Sunglasses')
    })
    expect(fake.registerTool).toHaveBeenCalledTimes(3)
    fake.unmount()
    expect(fake.signals.every((signal) => signal.aborted)).toBe(true)
    await expect(
      fake.call('addPackingItem', { name: 'Late item' }),
    ).rejects.toMatchObject({ name: 'AbortError' })
  })
  it('reads the latest human and agent changes, including commands before a render', async () => {
    const fake = await setup()
    await act(async () => {
      fake.result.current.addFromPerson('Sunglasses')
      const added = JSON.parse(
        (await fake.call('addPackingItem', { name: '  Notebook  ' })) as string,
      )
      await fake.call('setPackingItemPacked', {
        id: added.item.id,
        packed: true,
      })
      const listed = JSON.parse(
        (await fake.call('listPackingItems', {})) as string,
      )
      expect(listed.items).toHaveLength(5)
      expect(listed.items[4]).toMatchObject({
        name: 'Notebook',
        packed: true,
        source: 'assistant',
      })
    })
    expect(fake.result.current.items[4]?.packed).toBe(true)
    expect(fake.result.current.notice).toBe(
      'Assistant read the current packing list.',
    )
  })
  it('makes repeated additions and packed-state requests idempotent', async () => {
    const fake = await setup()
    await act(async () => {
      const one = JSON.parse(
        (await fake.call('addPackingItem', { name: 'Jacket' })) as string,
      )
      const two = JSON.parse(
        (await fake.call('addPackingItem', { name: ' jacket ' })) as string,
      )
      expect(two.item.id).toBe(one.item.id)
      expect(two.added).toBe(false)
      await fake.call('setPackingItemPacked', {
        id: one.item.id,
        packed: true,
      })
      await fake.call('setPackingItemPacked', {
        id: one.item.id,
        packed: true,
      })
    })
    expect(fake.result.current.items).toHaveLength(4)
    act(() => fake.result.current.setFromPerson('pack-4', false))
    expect(fake.result.current.items[3]?.packed).toBe(false)
  })
  it.each([
    ['addPackingItem', null],
    ['addPackingItem', []],
    ['addPackingItem', {}],
    ['addPackingItem', { name: '   ' }],
    ['addPackingItem', { name: 'x'.repeat(81) }],
    ['addPackingItem', { name: 'Hat', extra: true }],
    ['listPackingItems', { extra: true }],
    ['setPackingItemPacked', { id: 'missing', packed: true }],
    ['setPackingItemPacked', { id: 'pack-1', packed: 'true' }],
    ['setPackingItemPacked', { id: 'pack-1' }],
  ])(
    'rejects invalid input for %s without changing the list',
    async (name, input) => {
      const fake = await setup()
      await act(async () => {
        await expect(fake.call(name, input)).rejects.toThrow()
      })
      expect(fake.result.current.items).toHaveLength(3)
      expect(fake.result.current.items[0]?.packed).toBe(false)
      expect(fake.result.current.error).toBeTruthy()
    },
  )
  it('rejects an already canceled invocation without mutation', async () => {
    const fake = await setup()
    const controller = new AbortController()
    controller.abort()
    await expect(
      fake.call('addPackingItem', { name: 'Hat' }, controller.signal),
    ).rejects.toMatchObject({ name: 'AbortError' })
    expect(fake.result.current.items).toHaveLength(3)
  })
  it('caps the list and permits reading after validation errors', async () => {
    const fake = await setup()
    await act(async () => {
      for (let index = 0; index < 37; index++)
        await fake.call('addPackingItem', { name: `Item ${index}` })
      await expect(
        fake.call('addPackingItem', { name: 'Overflow' }),
      ).rejects.toThrow('40 items')
      const list = JSON.parse(
        (await fake.call('listPackingItems', {})) as string,
      )
      expect(list.items).toHaveLength(40)
    })
    expect(fake.result.current.error).toBeNull()
  })
  it('rolls back partial registration and stops late creation after unmount', async () => {
    const fake = fakeAdapter()
    fake.registerTool
      .mockImplementationOnce(async (tool, signal) => {
        fake.tools.push(tool)
        fake.signals.push(signal)
      })
      .mockRejectedValueOnce(new Error('Policy blocked tools'))
    const hook = renderHook(() => useWebmcpImperative(fake.adapter))
    await waitFor(() =>
      expect(hook.result.current.error).toBe('Policy blocked tools'),
    )
    expect(hook.result.current.support).toBe('unavailable')
    expect(fake.registerTool).toHaveBeenCalledTimes(2)
    expect(fake.signals[0]?.aborted).toBe(true)
    await expect(fake.call('listPackingItems', {})).rejects.toMatchObject({
      name: 'AbortError',
    })
    const late = fakeAdapter()
    let finish!: () => void
    late.registerTool.mockImplementationOnce(
      () =>
        new Promise<void>((resolve) => {
          finish = resolve
        }),
    )
    const pending = renderHook(() => useWebmcpImperative(late.adapter))
    pending.unmount()
    await act(async () => finish())
    expect(late.registerTool).toHaveBeenCalledOnce()
  })
  it('survives StrictMode cleanup and re-registration', async () => {
    const fake = fakeAdapter()
    const hook = renderHook(() => useWebmcpImperative(fake.adapter), {
      wrapper: StrictMode,
    })
    await waitFor(() => expect(hook.result.current.support).toBe('supported'))
    expect(fake.signals[0]?.aborted).toBe(true)
    expect(fake.signals.at(-1)?.aborted).toBe(false)
    hook.unmount()
    expect(fake.signals.every((signal) => signal.aborted)).toBe(true)
  })
})

describe('packing interface', () => {
  it('works without WebMCP, adds items, and marks them packed using keyboard', async () => {
    const user = userEvent.setup()
    render(<WebmcpImperativeDemo accent="blue" />)
    expect(
      await screen.findByText(/Assistant tools are unavailable/),
    ).toBeVisible()
    await user.type(screen.getByRole('textbox'), 'Sunglasses')
    await user.click(screen.getByRole('button', { name: 'Add item' }))
    expect(screen.getByRole('textbox')).toHaveValue('')
    const checkbox = screen.getByRole('checkbox', { name: 'Sunglasses' })
    checkbox.focus()
    await user.keyboard(' ')
    expect(checkbox).toBeChecked()
    expect(screen.getByText('2 of 4 packed')).toBeVisible()
  })
  it('keeps whitespace validation visible and renders user text safely', async () => {
    const user = userEvent.setup()
    render(<WebmcpImperativeDemo accent="blue" />)
    await user.type(screen.getByRole('textbox'), '   ')
    await user.click(screen.getByRole('button', { name: 'Add item' }))
    expect(screen.getByRole('alert')).toHaveTextContent('1–80 characters')
    await user.clear(screen.getByRole('textbox'))
    await user.type(screen.getByRole('textbox'), '<img src=x onerror=alert(1)>')
    await user.click(screen.getByRole('button', { name: 'Add item' }))
    expect(screen.getByText('<img src=x onerror=alert(1)>')).toBeVisible()
    expect(document.querySelector('img')).toBeNull()
  })
  it('renders native-adapter actions in the same checklist', async () => {
    const fake = fakeAdapter()
    vi.spyOn(webmcpImperativeApi, 'isSupported').mockReturnValue(true)
    vi.spyOn(webmcpImperativeApi, 'registerTool').mockImplementation(
      fake.registerTool,
    )
    render(<WebmcpImperativeDemo accent="blue" />)
    await waitFor(() => expect(fake.tools).toHaveLength(3))
    await act(async () => {
      await fake.call('addPackingItem', { name: 'Notebook' })
    })
    expect(screen.getByRole('checkbox', { name: 'Notebook' })).not.toBeChecked()
    await act(async () => {
      await fake.call('setPackingItemPacked', { id: 'pack-4', packed: true })
    })
    expect(screen.getByRole('checkbox', { name: 'Notebook' })).toBeChecked()
    expect(screen.getByRole('status')).toHaveTextContent(
      'Assistant marked Notebook packed.',
    )
  })
})
