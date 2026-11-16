import { act, cleanup, renderHook, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useChromeAiSession } from './use-chrome-ai-session'

afterEach(cleanup)

function deferred<T>() {
  let resolve!: (value: T) => void
  let reject!: (reason: unknown) => void
  const promise = new Promise<T>((yes, no) => {
    resolve = yes
    reject = no
  })
  return { promise, resolve, reject }
}

describe('explicit session preparation', () => {
  it('prepares without inference and lets a run join the same download', async () => {
    const creation = deferred<{ destroy: () => void }>()
    const create = vi.fn(() => creation.promise)
    const operation = vi.fn(async () => 'complete')
    const { result, unmount } = renderHook(() =>
      useChromeAiSession({
        availability: async () => 'downloadable',
        create,
      }),
    )
    await waitFor(() =>
      expect(result.current.state.capability).toBe('downloadable'),
    )
    let preparation!: Promise<boolean>
    let run!: Promise<unknown>
    act(() => {
      preparation = result.current.prepareSession()
    })
    expect(operation).not.toHaveBeenCalled()
    act(() => {
      run = result.current.run(operation)
    })
    expect(create).toHaveBeenCalledOnce()
    const destroy = vi.fn()
    await act(async () => {
      creation.resolve({ destroy })
      await Promise.all([preparation, run])
    })
    expect(operation).toHaveBeenCalledOnce()
    expect(result.current.state.request).toBe('success')
    unmount()
    expect(destroy).toHaveBeenCalledOnce()
  })

  it('destroys a canceled creation even when the native promise ignores abort, then retries', async () => {
    const creation = deferred<{ destroy: () => void }>()
    const destroy = vi.fn()
    const create = vi
      .fn()
      .mockReturnValueOnce(creation.promise)
      .mockResolvedValue({ destroy: vi.fn() })
    const { result } = renderHook(() =>
      useChromeAiSession({ availability: async () => 'downloadable', create }),
    )
    await waitFor(() =>
      expect(result.current.state.capability).toBe('downloadable'),
    )
    let preparation!: Promise<boolean>
    act(() => {
      preparation = result.current.prepareSession()
    })
    act(() => result.current.cancel())
    await act(async () => {
      creation.resolve({ destroy })
      expect(await preparation).toBe(false)
    })
    expect(destroy).toHaveBeenCalledOnce()
    expect(result.current.state.capability).toBe('downloadable')
    await act(async () => {
      expect(await result.current.prepareSession()).toBe(true)
    })
    expect(create).toHaveBeenCalledTimes(2)
  })

  it('discards a late operation result after cancellation', async () => {
    const operation = deferred<string>()
    const { result } = renderHook(() =>
      useChromeAiSession({
        availability: async () => 'available',
        create: async () => ({ destroy: vi.fn() }),
      }),
    )
    await waitFor(() => expect(result.current.state.capability).toBe('ready'))
    let run!: Promise<unknown>
    act(() => {
      run = result.current.run(() => operation.promise)
    })
    await act(async () => {})
    act(() => result.current.cancel())
    await act(async () => {
      operation.resolve('outdated')
      await run
    })
    expect(result.current.result).toBeNull()
    expect(result.current.state.request).toBe('canceled')
  })

  it('does not publish preparation state after unmount', async () => {
    const creation = deferred<{ destroy: () => void }>()
    const destroy = vi.fn()
    const { result, unmount } = renderHook(() =>
      useChromeAiSession({
        availability: async () => 'available',
        create: () => creation.promise,
      }),
    )
    let preparation!: Promise<boolean>
    act(() => {
      preparation = result.current.prepareSession()
    })
    unmount()
    creation.resolve({ destroy })
    expect(await preparation).toBe(false)
    expect(destroy).toHaveBeenCalledOnce()
  })
})

it('reports preparation progress and clears it on cancel', async () => {
  const creation = deferred<{ destroy: () => void }>()
  let progress!: (value: number) => void
  const { result } = renderHook(() =>
    useChromeAiSession({
      availability: async () => 'downloadable',
      create: (onProgress) => {
        progress = onProgress
        return creation.promise
      },
    }),
  )
  await waitFor(() =>
    expect(result.current.state.capability).toBe('downloadable'),
  )
  let preparation!: Promise<boolean>
  act(() => {
    preparation = result.current.prepareSession()
  })
  act(() => progress(0.5))
  expect(result.current.state.downloadProgress).toBe(0.5)
  act(() => result.current.cancel())
  expect(result.current.state.downloadProgress).toBeNull()
  expect(result.current.state.capability).toBe('downloadable')
  await act(async () => {
    creation.resolve({ destroy: vi.fn() })
    await preparation
  })
})

it('keeps a live request running when explicit preparation reuses its session', async () => {
  const operation = deferred<string>()
  const create = vi.fn(async () => ({ destroy: vi.fn() }))
  const { result } = renderHook(() =>
    useChromeAiSession({ availability: async () => 'available', create }),
  )
  let run!: Promise<unknown>
  await act(async () => {
    run = result.current.run(() => operation.promise)
  })
  expect(result.current.state.request).toBe('running')
  await act(async () => {
    expect(await result.current.prepareSession()).toBe(true)
  })
  expect(create).toHaveBeenCalledOnce()
  expect(result.current.state.request).toBe('running')
  await act(async () => {
    operation.resolve('Complete')
    await run
  })
  expect(result.current.state.request).toBe('success')
})

it('clears download progress when creation fails', async () => {
  const creation = deferred<{ destroy(): void }>()
  let progress!: (value: number) => void
  const { result } = renderHook(() =>
    useChromeAiSession({
      availability: async () => 'downloadable',
      create: (onProgress) => {
        progress = onProgress
        return creation.promise
      },
    }),
  )
  let preparation!: Promise<boolean>
  act(() => {
    preparation = result.current.prepareSession()
  })
  act(() => progress(0.5))
  await act(async () => {
    creation.reject(new Error('Download failed'))
    expect(await preparation).toBe(false)
  })
  expect(result.current.state.capability).toBe('error')
  expect(result.current.state.downloadProgress).toBeNull()
})

it('clears old progress on configuration change and ignores late old progress', async () => {
  const creation = deferred<{ destroy(): void }>()
  let progress!: (value: number) => void
  const { result, rerender } = renderHook(
    ({ pair }) =>
      useChromeAiSession({
        resetKey: pair,
        availability: async () =>
          pair === 'old' ? 'downloadable' : 'unavailable',
        create: (onProgress) => {
          progress = onProgress
          return creation.promise
        },
      }),
    { initialProps: { pair: 'old' } },
  )
  let preparation!: Promise<boolean>
  act(() => {
    preparation = result.current.prepareSession()
  })
  act(() => progress(0.5))
  rerender({ pair: 'new' })
  await waitFor(() =>
    expect(result.current.state.capability).toBe('unavailable'),
  )
  act(() => progress(0.9))
  expect(result.current.state.downloadProgress).toBeNull()
  const destroy = vi.fn()
  await act(async () => {
    creation.resolve({ destroy })
    expect(await preparation).toBe(false)
  })
  expect(destroy).toHaveBeenCalledOnce()
})
