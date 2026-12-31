import type { Book, ProgressEntry } from '../types/book'

export function booksReadInYear(books: Book[], year: number): Book[] {
  return books.filter((b) => {
    if (b.status !== 'lidos' || !b.fim) return false
    const y = Number(b.fim.slice(0, 4))
    return y === year
  })
}

export function pagesReadInYear(books: Book[], year: number): number {
  return booksReadInYear(books, year).reduce((sum, b) => {
    const pages = b.paginas > 0 ? b.paginas : b.pagina_atual
    return sum + pages
  }, 0)
}

export function averageRating(books: Book[]): number | null {
  const rated = books.filter(
    (b) => b.status === 'lidos' && b.nota !== null && b.nota > 0,
  )
  if (rated.length === 0) return null
  const sum = rated.reduce((s, b) => s + (b.nota ?? 0), 0)
  return Math.round((sum / rated.length) * 10) / 10
}

function uniqueDays(entries: ProgressEntry[]): string[] {
  const set = new Set(entries.map((e) => e.data.slice(0, 10)))
  return [...set].sort()
}

export function readingStreak(
  entries: ProgressEntry[],
  today = todayLocal(),
): number {
  const days = uniqueDays(entries)
  if (days.length === 0) return 0
  let streak = 0
  let cursor = today
  const daySet = new Set(days)
  while (daySet.has(cursor)) {
    streak += 1
    cursor = shiftDate(cursor, -1)
  }
  return streak
}

function todayLocal(): string {
  const d = new Date()
  const offset = d.getTimezoneOffset()
  const local = new Date(d.getTime() - offset * 60_000)
  return local.toISOString().slice(0, 10)
}

function shiftDate(isoDate: string, delta: number): string {
  const [y, m, day] = isoDate.split('-').map(Number)
  const d = new Date(Date.UTC(y, m - 1, day))
  d.setUTCDate(d.getUTCDate() + delta)
  return d.toISOString().slice(0, 10)
}

export interface StatsSummary {
  lidosAno: number
  paginasAno: number
  sequencia: number
  notaMedia: number | null
}

export function computeStats(
  books: Book[],
  progress: ProgressEntry[],
  year = new Date().getFullYear(),
): StatsSummary {
  return {
    lidosAno: booksReadInYear(books, year).length,
    paginasAno: pagesReadInYear(books, year),
    sequencia: readingStreak(progress),
    notaMedia: averageRating(books),
  }
}

export function booksFinishedPerMonth(
  books: Book[],
  year: number,
): number[] {
  const months = Array.from({ length: 12 }, () => 0)
  for (const b of booksReadInYear(books, year)) {
    if (!b.fim) continue
    const m = Number(b.fim.slice(5, 7))
    if (m >= 1 && m <= 12) months[m - 1] += 1
  }
  return months
}

export function topAuthors(
  books: Book[],
  limit = 5,
): { name: string; count: number }[] {
  const counts = new Map<string, number>()
  for (const b of books.filter((x) => x.status === 'lidos')) {
    const primary = (b.autores.split(',')[0] ?? b.autores).trim()
    if (!primary) continue
    counts.set(primary, (counts.get(primary) ?? 0) + 1)
  }
  return [...counts.entries()]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, limit)
}