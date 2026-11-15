import { act, cleanup, renderHook, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  proofreaderApi,
  proofreaderOptions,
  type ProofreaderAdapter,
  type ProofreaderSession,
} from './proofreader-api'
import { useProofreader } from './use-proofreader'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})
describe('Proofreader lifecycle', () => {
  it('reports unavailable when the native global is absent', async () => {
    vi.stubGlobal('Proofreader', undefined)
    await expect(proofreaderApi.availability()).resolves.toBe('unavailable')
  })
  it('uses matching English options for availability and creation', async () => {
    const availability = vi.fn(async () => 'available')
    const create = vi.fn(async () => ({ proofread: vi.fn(), destroy: vi.fn() }))
    vi.stubGlobal('Proofreader', { availability, create })
    await proofreaderApi.availability()
    const controller = new AbortController()
    await proofreaderApi.create(vi.fn(), controller.signal)
    expect(availability).toHaveBeenCalledWith(proofreaderOptions)
    expect(create).toHaveBeenCalledWith(
      expect.objectContaining({
        ...proofreaderOptions,
        signal: controller.signal,
        monitor: expect.any(Function),
      }),
    )
  })
  it('reuses its session and keeps each result tied to the submitted source', async () => {
    const session = {
      proofread: vi.fn(async () => ({
        correctedInput: 'Model result',
        corrections: [],
      })),
      destroy: vi.fn(),
    }
    const adapter: ProofreaderAdapter = {
      availability: vi.fn(async (): Promise<Availability> => 'available'),
      create: vi.fn(async () => session),
    }
    const { result, unmount } = renderHook(() => useProofreader(adapter))
    await waitFor(() => expect(result.current.capability).toBe('ready'))
    await act(() => result.current.proofread('First source'))
    expect(result.current.completedProofread?.input).toBe('First source')
    await act(() => result.current.proofread('Second source'))
    expect(result.current.completedProofread?.input).toBe('Second source')
    expect(adapter.create).toHaveBeenCalledOnce()
    unmount()
    expect(session.destroy).toHaveBeenCalledOnce()
  })
  it('reports download progress and cancels preparation', async () => {
    const adapter: ProofreaderAdapter = {
      availability: vi.fn(async (): Promise<Availability> => 'downloadable'),
      create: vi.fn((onProgress, signal) => {
        onProgress(0.4)
        return new Promise<ProofreaderSession>((_resolve, reject) => {
          signal?.addEventListener('abort', () =>
            reject(new DOMException('Canceled', 'AbortError')),
          )
        })
      }),
    }
    const { result } = renderHook(() => useProofreader(adapter))
    await waitFor(() => expect(result.current.capability).toBe('downloadable'))
    act(() => {
      void result.current.proofread('Review')
    })
    await waitFor(() => expect(result.current.downloadProgress).toBe(0.4))
    act(() => result.current.cancel())
    await waitFor(() => expect(result.current.request).toBe('canceled'))
    expect(result.current.capability).toBe('downloadable')
    expect(result.current.downloadProgress).toBeNull()
  })
})
