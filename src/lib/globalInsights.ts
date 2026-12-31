import type { Book, ProgressEntry } from '../types/book'
import { readingStreak } from './stats'

function parseDay(iso: string): string {
  return iso.slice(0, 10)
}

export function overallPagesPerDay(
  books: Book[],
  progress: ProgressEntry[],
): number | null {
  const byBook = new Map<string, ProgressEntry[]>()
  for (const e of progress) {
    const list = byBook.get(e.livro_id) ?? []
    list.push(e)
    byBook.set(e.livro_id, list)
  }
  let totalPages = 0
  const daySet = new Set<string>()
  for (const book of books) {
    const entries = [...(byBook.get(book.id) ?? [])].sort((a, b) =>
      a.data.localeCompare(b.data),
    )
    if (entries.length >= 2) {
      totalPages += Math.max(0, entries.at(-1)!.pagina - entries[0]!.pagina)
      for (const e of entries) daySet.add(parseDay(e.data))
    } else if (book.pagina_atual > 0 && book.inicio) {
      totalPages += book.pagina_atual
      daySet.add(parseDay(book.inicio))
      daySet.add(parseDay(new Date().toISOString()))
    }
  }
  if (totalPages === 0 || daySet.size === 0) return null
  return Math.round((totalPages / daySet.size) * 10) / 10
}

export function readingCalendarCounts(
  progress: ProgressEntry[],
): Map<string, number> {
  const map = new Map<string, number>()
  for (const e of progress) {
    const day = parseDay(e.data)
    map.set(day, (map.get(day) ?? 0) + 1)
  }
  return map
}

export function averageDaysToFinish(books: Book[]): number | null {
  const finished = books.filter(
    (b) => b.status === 'lidos' && b.inicio && b.fim,
  )
  if (finished.length === 0) return null
  let sum = 0
  for (const b of finished) {
    const start = dayMs(parseDay(b.inicio))
    const end = dayMs(parseDay(b.fim))
    sum += Math.max(1, Math.floor((end - start) / 86_400_000) + 1)
  }
  return Math.round((sum / finished.length) * 10) / 10
}

export function longestBook(books: Book[]): Book | null {
  const withPages = books.filter((b) => b.paginas > 0)
  if (withPages.length === 0) return null
  return withPages.reduce((a, b) => (b.paginas > a.paginas ? b : a))
}

function dayMs(day: string): number {
  const [y, m, d] = day.split('-').map(Number)
  return Date.UTC(y, m - 1, d)
}

export function bestReadingStreak(progress: ProgressEntry[]): number {
  const days = [...new Set(progress.map((e) => parseDay(e.data)))].sort()
  if (days.length === 0) return 0
  let best = 1
  let run = 1
  for (let i = 1; i < days.length; i += 1) {
    const prev = dayMs(days[i - 1])
    const cur = dayMs(days[i])
    if (cur - prev === 86_400_000) {
      run += 1
      best = Math.max(best, run)
    } else {
      run = 1
    }
  }
  return Math.max(best, readingStreak(progress))
}

export function booksFinishedPerMonthAll(
  books: Book[],
): { month: string; count: number }[] {
  const counts = new Map<string, number>()
  for (const b of books) {
    if (b.status !== 'lidos' || !b.fim) continue
    const month = b.fim.slice(0, 7)
    counts.set(month, (counts.get(month) ?? 0) + 1)
  }
  return [...counts.entries()]
    .map(([month, count]) => ({ month, count }))
    .sort((a, b) => b.month.localeCompare(a.month))
}

export interface GlobalInsights {
  totalBooks: number
  readingNow: number
  completed: number
  pagesReadTotal: number
  pagesPerDay: number
  avgDaysToFinish: number | null
  longestBook: Book | null
  currentStreak: number
  bestStreak: number
  booksPerMonth: { month: string; count: number }[]
}

export function computeGlobalInsights(
  books: Book[],
  progress: ProgressEntry[],
): GlobalInsights {
  const readingNow = books.filter((b) => b.status === 'lendo').length
  const completed = books.filter((b) => b.status === 'lidos').length
  const pagesReadTotal = books.reduce((sum, b) => {
    if (b.status === 'lidos' && b.paginas > 0) return sum + b.paginas
    return sum + b.pagina_atual
  }, 0)
  const ppd = overallPagesPerDay(books, progress) ?? 0
  return {
    totalBooks: books.length,
    readingNow,
    completed,
    pagesReadTotal,
    pagesPerDay: ppd,
    avgDaysToFinish: averageDaysToFinish(books),
    longestBook: longestBook(books),
    currentStreak: readingStreak(progress),
    bestStreak: bestReadingStreak(progress),
    booksPerMonth: booksFinishedPerMonthAll(books),
  }
}