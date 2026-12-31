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
import { runSync, seedDemoIfEmpty } from '../sync/engine'
import type { Book, BookStatus, ProgressEntry } from '../types/book'

interface BooksContextValue {
  books: Book[]
  progress: ProgressEntry[]
  loading: boolean
  refresh: () => Promise<void>
  booksByStatus: (status: BookStatus) => Book[]
}

const BooksContext = createContext<BooksContextValue | null>(null)

export function BooksProvider({ children }: { children: ReactNode }) {
  const [books, setBooks] = useState<Book[]>([])
  const [progress, setProgress] = useState<ProgressEntry[]>([])
  const [loading, setLoading] = useState(true)

  const refresh = useCallback(async () => {
    const [b, p] = await Promise.all([getAllBooks(), getAllProgress()])
    setBooks(b)
    setProgress(p)
  }, [])

  useEffect(() => {
    let active = true
    ;(async () => {
      await seedDemoIfEmpty()
      await runSync().catch(() => undefined)
      if (!active) return
      await refresh()
      if (active) setLoading(false)
    })()
    const onOnline = () => {
      void runSync().then(refresh)
    }
    window.addEventListener('online', onOnline)
    return () => {
      active = false
      window.removeEventListener('online', onOnline)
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

  const value = useMemo(
    () => ({ books, progress, loading, refresh, booksByStatus }),
    [books, progress, loading, refresh, booksByStatus],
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