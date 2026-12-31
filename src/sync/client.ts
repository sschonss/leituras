import type { Book, ProgressEntry } from '../types/book'
import type { OutboxItem } from '../lib/merge'

export interface SyncListResponse {
  livros: Book[]
  progresso: ProgressEntry[]
}

export interface SyncRequestBody {
  token: string
  action: string
  payload?: unknown
}

export async function postSync<T>(
  url: string,
  body: SyncRequestBody,
  fetchImpl: typeof fetch = fetch,
): Promise<T> {
  const res = await fetchImpl(url, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
    body: JSON.stringify(body),
  })
  if (!res.ok) {
    const text = await res.text()
    throw new Error(text || `HTTP ${res.status}`)
  }
  return (await res.json()) as T
}

export async function testConnection(
  url: string,
  token: string,
  fetchImpl: typeof fetch = fetch,
): Promise<boolean> {
  const data = await postSync<SyncListResponse & { ok?: boolean }>(
    url,
    { token, action: 'list' },
    fetchImpl,
  )
  if (data.ok === false) return false
  return Array.isArray(data.livros)
}

export async function pullRemote(
  url: string,
  token: string,
  fetchImpl: typeof fetch = fetch,
): Promise<SyncListResponse> {
  return postSync<SyncListResponse>(url, { token, action: 'list' }, fetchImpl)
}

export async function sendOutboxItem(
  url: string,
  token: string,
  item: OutboxItem,
  fetchImpl: typeof fetch = fetch,
): Promise<boolean> {
  switch (item.type) {
    case 'upsertBook':
      await postSync(url, {
        token,
        action: 'upsertBook',
        payload: item.book,
      }, fetchImpl)
      return true
    case 'deleteBook':
      await postSync(url, {
        token,
        action: 'deleteBook',
        payload: { id: item.id },
      }, fetchImpl)
      return true
    case 'logProgress':
      await postSync(url, {
        token,
        action: 'logProgress',
        payload: item.entry,
      }, fetchImpl)
      return true
    case 'reorder':
      await postSync(url, {
        token,
        action: 'reorder',
        payload: { ids: item.ids },
      }, fetchImpl)
      return true
    default:
      return false
  }
}