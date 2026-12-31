import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { getAllBooks, getAllProgress } from '../db'
import { getSyncMeta, runSync, seedDemoIfEmpty } from '../sync/engine'
import type { Book, BookStatus, ProgressEntry } from '../types/book'
import { hasSyncConfigured, loadSyncSettings } from '../lib/settings'
import { requestPersistentStorage } from '../lib/persistStorage'

interface SyncMeta {
  syncing: boolean
  lastSyncAt: number | null
  lastSyncFailed: boolean
}

interface BooksContextValue {
  books: Book[]
  progress: ProgressEntry[]
  loading: boolean
  syncMeta: SyncMeta
  refresh: () => Promise<void>
  syncNow: () => Promise<void>
  booksByStatus: (status: BookStatus) => Book[]
  progressForBook: (id: string) => ProgressEntry[]
}

const BooksContext = createContext<BooksContextValue | null>(null)

export function BooksProvider({ children }: { children: ReactNode }) {
  const [books, setBooks] = useState<Book[]>([])
  const [progress, setProgress] = useState<ProgressEntry[]>([])
  const [loading, setLoading] = useState(true)
  const [syncMeta, setSyncMeta] = useState<SyncMeta>(getSyncMeta())

  const refresh = useCallback(async () => {
    const [b, p] = await Promise.all([getAllBooks(), getAllProgress()])
    setBooks(b)
    setProgress(p)
    setSyncMeta(getSyncMeta())
  }, [])

  const syncNow = useCallback(async () => {
    if (!hasSyncConfigured(loadSyncSettings())) return
    await runSync().catch(() => undefined)
    await refresh()
  }, [refresh])

  useEffect(() => {
    let active = true
    ;(async () => {
      await seedDemoIfEmpty()
      void requestPersistentStorage()
      await runSync().catch(() => undefined)
      if (!active) return
      await refresh()
      if (active) setLoading(false)
    })()
    const onOnline = () => {
      void runSync().then(refresh)
    }
    window.addEventListener('online', onOnline)
    const tick = window.setInterval(() => setSyncMeta(getSyncMeta()), 400)
    return () => {
      active = false
      window.removeEventListener('online', onOnline)
      window.clearInterval(tick)
    }
  }, [refresh])

  const booksByStatus = useCallback(
    (status: BookStatus) => {
      const filtered = books.filter((b) => b.status === status)
      if (status === 'proximas') {
        return [...filtered].sort((a, b) => a.ordem - b.ordem)
      }
      return filtered.sort((a, b) => b.atualizado_em.localeCompare(a.atualizado_em))
    },
    [books],
  )

  const progressForBook = useCallback(
    (id: string) =>
      progress
        .filter((p) => p.livro_id === id)
        .sort((a, b) => a.data.localeCompare(b.data)),
    [progress],
  )

  const value = useMemo(
    () => ({
      books,
      progress,
      loading,
      syncMeta,
      refresh,
      syncNow,
      booksByStatus,
      progressForBook,
    }),
    [
      books,
      progress,
      loading,
      syncMeta,
      refresh,
      syncNow,
      booksByStatus,
      progressForBook,
    ],
  )

  return (
    <BooksContext.Provider value={value}>{children}</BooksContext.Provider>
  )
}

export function useBooksContext(): BooksContextValue {
  const ctx = useContext(BooksContext)
  if (!ctx) throw new Error('BooksProvider')
  return ctx
}