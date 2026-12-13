import { describe, expect, it, vi } from 'vitest'

import { ApiError, getJson, isAbortError } from './http'

describe('getJson', () => {
  it('keeps an abort while reading the body as an AbortError, not an ApiError', async () => {
    const abort = new DOMException('The operation was aborted.', 'AbortError')
    const response = { ok: true, status: 200, json: () => Promise.reject(abort) }
    vi.stubGlobal('fetch', vi.fn(async () => response as unknown as Response))

    const error = await getJson('https://api.test/x').catch((caught: unknown) => caught)

    expect(isAbortError(error)).toBe(true)
    expect(error).not.toBeInstanceOf(ApiError)
    vi.unstubAllGlobals()
  })

  it('reports an unreadable body as an ApiError', async () => {
    const response = { ok: true, status: 200, json: () => Promise.reject(new SyntaxError('bad')) }
    vi.stubGlobal('fetch', vi.fn(async () => response as unknown as Response))

    await expect(getJson('https://api.test/x')).rejects.toThrow(/could not be read/)
    vi.unstubAllGlobals()
  })
})
