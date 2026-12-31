import type { Book, ProgressEntry } from '../types/book'

function pickNewer<T extends { id: string; atualizado_em?: string; data?: string }>(
  a: T,
  b: T,
): T {
  const aTime = a.atualizado_em ?? a.data ?? ''
  const bTime = b.atualizado_em ?? b.data ?? ''
  return aTime >= bTime ? a : b
}

export function mergeBooks(local: Book[], remote: Book[]): Book[] {
  const map = new Map<string, Book>()
  for (const book of local) map.set(book.id, book)
  for (const book of remote) {
    const existing = map.get(book.id)
    map.set(book.id, existing ? pickNewer(existing, book) : book)
  }
  return [...map.values()]
}

function pickNewerProgress(a: ProgressEntry, b: ProgressEntry): ProgressEntry {
  return a.data >= b.data ? a : b
}

export function mergeProgress(
  local: ProgressEntry[],
  remote: ProgressEntry[],
): ProgressEntry[] {
  const map = new Map<string, ProgressEntry>()
  for (const entry of local) map.set(entry.id, entry)
  for (const entry of remote) {
    const existing = map.get(entry.id)
    map.set(entry.id, existing ? pickNewerProgress(existing, entry) : entry)
  }
  return [...map.values()]
}

export type OutboxItem =
  | { type: 'upsertBook'; book: Book }
  | { type: 'deleteBook'; id: string }
  | { type: 'logProgress'; entry: ProgressEntry }
  | { type: 'reorder'; ids: string[] }

export function applyOutboxToRemote(
  items: OutboxItem[],
  send: (item: OutboxItem) => Promise<boolean>,
): Promise<OutboxItem[]> {
  return (async () => {
    const remaining: OutboxItem[] = []
    for (const item of items) {
      const ok = await send(item)
      if (!ok) remaining.push(item)
    }
    return remaining
  })()
}

export function reconcileAfterPull(
  localBooks: Book[],
  remoteBooks: Book[],
  outbox: OutboxItem[],
): Book[] {
  const pendingUpserts = outbox
    .filter((o): o is Extract<OutboxItem, { type: 'upsertBook' }> => o.type === 'upsertBook')
    .map((o) => o.book)
  const pendingDeletes = new Set(
    outbox
      .filter((o): o is Extract<OutboxItem, { type: 'deleteBook' }> => o.type === 'deleteBook')
      .map((o) => o.id),
  )
  let merged = mergeBooks(localBooks, remoteBooks)
  merged = mergeBooks(merged, pendingUpserts)
  merged = merged.filter((b) => !pendingDeletes.has(b.id))
  return merged
}