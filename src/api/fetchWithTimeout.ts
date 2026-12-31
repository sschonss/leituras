const DEFAULT_TIMEOUT_MS = 12_000

export async function fetchWithTimeout(
  input: RequestInfo | URL,
  init: RequestInit | undefined,
  fetchImpl: typeof fetch,
  timeoutMs = DEFAULT_TIMEOUT_MS,
): Promise<Response> {
  const ac = new AbortController()
  const timer = globalThis.setTimeout(() => ac.abort(), timeoutMs)
  try {
    return await fetchImpl(input, { ...init, signal: ac.signal })
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new Error('fetch-timeout')
    }
    throw err
  } finally {
    globalThis.clearTimeout(timer)
  }
}