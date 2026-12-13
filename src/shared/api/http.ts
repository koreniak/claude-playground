/** A failed API request, with a message that can be shown to the user. */
export class ApiError extends Error {
  readonly status: number | null

  constructor(message: string, status: number | null = null) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

export function isAbortError(error: unknown): boolean {
  return error instanceof DOMException && error.name === 'AbortError'
}

/** GET a JSON resource; network failures and non-OK statuses become an ApiError. */
export async function getJson<T>(url: string, signal?: AbortSignal): Promise<T> {
  let response: Response
  try {
    response = await fetch(url, { signal })
  } catch (error) {
    if (isAbortError(error)) throw error
    throw new ApiError(
      "Can't reach PokéAPI. Check your internet connection and try again.",
    )
  }

  if (!response.ok) {
    throw new ApiError(
      `PokéAPI responded with an error (HTTP ${response.status}). Please try again later.`,
      response.status,
    )
  }

  try {
    return (await response.json()) as T
  } catch (error) {
    // An abort can also land while the body is being read.
    if (isAbortError(error)) throw error
    throw new ApiError('PokéAPI sent data that could not be read. Please try again.')
  }
}
