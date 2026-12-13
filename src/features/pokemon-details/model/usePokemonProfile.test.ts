import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { fakePokeApi } from '@/entities/pokemon/testing'

import { PROFILE_TIMEOUT_MS, resetPokemonProfiles, usePokemonProfile } from './usePokemonProfile'

// A request that never answers; it fails only when its signal is aborted, like the real fetch.
function stalledFetch(_input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  return new Promise((_resolve, reject) => {
    init?.signal?.addEventListener('abort', () => reject(init.signal?.reason))
  })
}

describe('usePokemonProfile', () => {
  beforeEach(() => {
    resetPokemonProfiles()
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('gives up on a stalled request, so "Try again" sends a new one', async () => {
    const fetchMock = vi.fn<typeof fetch>(stalledFetch)
    vi.stubGlobal('fetch', fetchMock)

    const { result } = renderHook(() => usePokemonProfile(25))
    expect(result.current.status).toBe('loading')

    await act(async () => {
      await vi.advanceTimersByTimeAsync(PROFILE_TIMEOUT_MS)
    })
    expect(result.current.status).toBe('error')
    expect(result.current.isNotFound).toBe(false)
    expect(result.current.error).toMatch(/can't reach pokéapi/i)

    fetchMock.mockImplementation(fakePokeApi(100))
    await act(async () => {
      result.current.retry()
      await vi.runOnlyPendingTimersAsync()
    })
    expect(result.current.status).toBe('success')
    expect(result.current.profile?.id).toBe(25)
  })
})
