import Dexie, { type Table } from 'dexie'
import type { Book, ProgressEntry } from '../types/book'
import type { OutboxItem } from '../lib/merge'

export class LeiturasDb extends Dexie {
  livros!: Table<Book, string>
  progresso!: Table<ProgressEntry, string>
  outbox!: Table<{ id: string; item: OutboxItem; createdAt: string }, string>
  meta!: Table<{ key: string; value: string }, string>

  constructor() {
    super('leituras')
    this.version(1).stores({
      livros: 'id, status, ordem, atualizado_em',
      progresso: 'id, livro_id, data',
      outbox: 'id, createdAt',
      meta: 'key',
    })
    this.version(2)
      .stores({
        livros: 'id, status, ordem, atualizado_em',
        progresso: 'id, livro_id, data',
        outbox: 'id, createdAt',
        meta: 'key',
      })
      .upgrade(async (tx) => {
        await tx
          .table('meta')
          .put({ key: 'schema_version', value: '2' })
      })
  }
}

export const DB_SCHEMA_VERSION = 2

export const db = new LeiturasDb()

export async function getAllBooks(): Promise<Book[]> {
  return db.livros.orderBy('ordem').toArray()
}

export async function saveBook(book: Book): Promise<void> {
  await db.livros.put(book)
}

export async function deleteBook(id: string): Promise<void> {
  await db.livros.delete(id)
  await db.progresso.where('livro_id').equals(id).delete()
}

export async function addProgress(entry: ProgressEntry): Promise<void> {
  await db.progresso.put(entry)
}

export async function getProgressForBook(livroId: string): Promise<ProgressEntry[]> {
  return db.progresso.where('livro_id').equals(livroId).sortBy('data')
}

export async function getAllProgress(): Promise<ProgressEntry[]> {
  return db.progresso.toArray()
}

export async function enqueueOutbox(item: OutboxItem): Promise<void> {
  await db.outbox.put({
    id: crypto.randomUUID(),
    item,
    createdAt: new Date().toISOString(),
  })
}

export async function getOutbox(): Promise<OutboxItem[]> {
  const rows = await db.outbox.orderBy('createdAt').toArray()
  return rows.map((r) => r.item)
}

export async function setOutbox(items: OutboxItem[]): Promise<void> {
  await db.outbox.clear()
  const now = new Date().toISOString()
  await db.outbox.bulkPut(
    items.map((item) => ({
      id: crypto.randomUUID(),
      item,
      createdAt: now,
    })),
  )
}

export async function clearOutbox(): Promise<void> {
  await db.outbox.clear()
}