import 'fake-indexeddb/auto'
import { describe, expect, it, beforeEach, vi } from 'vitest'
import Dexie from 'dexie'
import { createBook } from '../lib/bookFactory'

async function seedVersion1Only() {
  await Dexie.delete('leituras')
  const legacy = new Dexie('leituras')
  legacy.version(1).stores({
    livros: 'id, status, ordem, atualizado_em',
    progresso: 'id, livro_id, data',
    outbox: 'id, createdAt',
    meta: 'key',
  })
  await legacy.open()
  const userBook = createBook({
    id: 'user-real-1',
    titulo: 'Livro Real',
    autores: 'Autor',
    status: 'quero_ler',
    paginas: 88,
  })
  await legacy.table('livros').add(userBook)
  await legacy.close()
}

describe('dexie upgrade v1 → v2', () => {
  beforeEach(async () => {
    vi.resetModules()
    await seedVersion1Only()
  })

  it('preserva livros reais, grava schema v2 e não reseed demo', async () => {
    const { db, getAllBooks } = await import('./index')
    await db.open()
    const books = await getAllBooks()
    expect(books).toHaveLength(1)
    expect(books[0].id).toBe('user-real-1')
    expect(books[0].titulo).toBe('Livro Real')

    const schema = await db.meta.get('schema_version')
    expect(schema?.value).toBe('2')

    const { seedDemoIfEmpty } = await import('../sync/engine')
    await seedDemoIfEmpty()
    const afterSeed = await getAllBooks()
    expect(afterSeed).toHaveLength(1)
    expect(afterSeed.some((b) => b.id.startsWith('demo-'))).toBe(false)
  })
})