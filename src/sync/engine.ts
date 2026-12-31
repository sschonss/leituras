import {
  clearOutbox,
  db,
  enqueueOutbox,
  getAllBooks,
  getAllProgress,
  getOutbox,
  saveBook,
  setOutbox,
} from '../db'
import {
  applyOutboxToRemote,
  mergeProgress,
  reconcileAfterPull,
} from '../lib/merge'
import { hasSyncConfigured, loadSyncSettings } from '../lib/settings'
import { loadAppSettings, saveAppSettings } from '../lib/appSettings'
import { isDemoBookId, purgeDemoBooks } from '../lib/demo'
import { pullRemote, sendOutboxItem } from './client'
import type { Book, ProgressEntry } from '../types/book'
import { createBook } from '../lib/bookFactory'

export async function persistBookWithSync(book: Book): Promise<void> {
  if (!isDemoBookId(book.id)) await purgeDemoBooks()
  await saveBook(book)
  await enqueueOutbox({ type: 'upsertBook', book })
  void runSync()
}

export async function persistDeleteWithSync(id: string): Promise<void> {
  await db.livros.delete(id)
  await enqueueOutbox({ type: 'deleteBook', id })
  void runSync()
}

export async function persistProgressWithSync(
  entry: ProgressEntry,
): Promise<void> {
  await db.progresso.put(entry)
  await enqueueOutbox({ type: 'logProgress', entry })
  void runSync()
}

export async function persistDeleteProgressWithSync(id: string): Promise<void> {
  await db.progresso.delete(id)
  void runSync()
}

export async function persistReorderWithSync(
  books: Book[],
): Promise<void> {
  await db.transaction('rw', db.livros, async () => {
    for (const b of books) await db.livros.put(b)
  })
  await enqueueOutbox({
    type: 'reorder',
    ids: books.map((b) => b.id),
  })
  void runSync()
}

let syncing = false
let lastSyncAt: number | null = null
let lastSyncFailed = false

export function getSyncMeta() {
  return { syncing, lastSyncAt, lastSyncFailed }
}

export async function runSync(fetchImpl: typeof fetch = fetch): Promise<void> {
  if (syncing) return
  const settings = loadSyncSettings()
  if (!hasSyncConfigured(settings)) return
  syncing = true
  lastSyncFailed = false
  try {
    const remote = await pullRemote(settings.url, settings.token, fetchImpl)
    const localBooks = await getAllBooks()
    const outbox = await getOutbox()
    const mergedBooks = reconcileAfterPull(
      localBooks,
      remote.livros ?? [],
      outbox,
    )
    const localProgress = await getAllProgress()
    const mergedProgress = mergeProgress(localProgress, remote.progresso ?? [])
    await db.transaction('rw', db.livros, db.progresso, async () => {
      await db.livros.clear()
      await db.livros.bulkPut(mergedBooks)
      await db.progresso.clear()
      await db.progresso.bulkPut(mergedProgress)
    })
    const remaining = await applyOutboxToRemote(outbox, (item) =>
      sendOutboxItem(settings.url, settings.token, item, fetchImpl).catch(
        () => false,
      ),
    )
    if (remaining.length === 0) await clearOutbox()
    else await setOutbox(remaining)
    const books = await getAllBooks()
    if (books.some((b) => !isDemoBookId(b.id))) await purgeDemoBooks()
    lastSyncAt = Date.now()
  } catch {
    lastSyncFailed = true
  } finally {
    syncing = false
  }
}

export async function importBooksLocal(books: Book[]): Promise<void> {
  if (books.some((b) => !isDemoBookId(b.id))) await purgeDemoBooks()
  await db.transaction('rw', db.livros, async () => {
    for (const b of books) await db.livros.put(b)
  })
  for (const book of books) {
    await enqueueOutbox({ type: 'upsertBook', book })
  }
  void runSync()
}

export async function clearDemoLibrary(): Promise<void> {
  await purgeDemoBooks()
  saveAppSettings({ skipDemoSeed: true })
}

export function seedDemoIfEmpty(): Promise<void> {
  return (async () => {
    const app = loadAppSettings()
    if (app.skipDemoSeed) return
    if (hasSyncConfigured(loadSyncSettings())) return
    const count = await db.livros.count()
    if (count > 0) return
    const cover = (file: string) =>
      `${import.meta.env.BASE_URL}demo-covers/${file}`
    const demo = [
      createBook({
        id: 'demo-dom-casmurro',
        titulo: 'Dom Casmurro',
        autores: 'Machado de Assis',
        status: 'lidos',
        paginas: 256,
        pagina_atual: 256,
        nota: 5,
        fim: `${new Date().getFullYear()}-06-15`,
        inicio: `${new Date().getFullYear()}-06-01`,
        categorias: 'Ficção',
        capa: cover('dom-casmurro.jpg'),
        editora: 'Ática',
        publicado_em: '1899',
      }),
      createBook({
        id: 'demo-hobbit',
        titulo: 'O Hobbit',
        autores: 'J.R.R. Tolkien',
        status: 'lendo',
        paginas: 336,
        pagina_atual: 120,
        inicio: todayIso(),
        ordem: 1,
        capa: cover('hobbit.jpg'),
        editora: 'HarperCollins',
        publicado_em: '1937',
      }),
      createBook({
        id: 'demo-1984',
        titulo: '1984',
        autores: 'George Orwell',
        status: 'proximas',
        paginas: 328,
        ordem: 2,
        capa: cover('1984.jpg'),
        editora: 'Signet Classic',
        publicado_em: '1949',
      }),
      createBook({
        id: 'demo-cem-anos',
        titulo: 'Cem Anos de Solidão',
        autores: 'Gabriel García Márquez',
        status: 'quero_ler',
        paginas: 417,
        capa: cover('cem-anos.jpg'),
        editora: 'Harper Perennial',
        publicado_em: '1967',
      }),
    ]
    await db.livros.bulkPut(demo)
  })()
}

function todayIso(): string {
  return new Date().toISOString().slice(0, 10)
}