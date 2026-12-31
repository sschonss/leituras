import type { Book, ProgressEntry } from '../types/book'

function parseDay(iso: string): string {
  return iso.slice(0, 10)
}

function dayMs(day: string): number {
  const [y, m, d] = day.split('-').map(Number)
  return Date.UTC(y, m - 1, d)
}

function daysBetween(startDay: string, endDay: string): number {
  const diff = (dayMs(endDay) - dayMs(startDay)) / 86_400_000
  return Math.max(1, Math.floor(diff) + 1)
}

export interface BookReadingInsights {
  daysReading: number
  pagesLeft: number
  pagesPerDay: number | null
  estimatedFinish: string | null
}

export function computeBookInsights(
  book: Book,
  history: ProgressEntry[],
  today = parseDay(new Date().toISOString()),
): BookReadingInsights {
  const sorted = [...history].sort((a, b) => a.data.localeCompare(b.data))
  const startDay = book.inicio
    ? parseDay(book.inicio)
    : sorted[0]
      ? parseDay(sorted[0].data)
      : today
  const endDay =
    book.status === 'lidos' && book.fim
      ? parseDay(book.fim)
      : today
  const daysReading = daysBetween(startDay, endDay)

  let pagesRead = book.pagina_atual
  if (sorted.length >= 2) {
    pagesRead = Math.max(0, sorted[sorted.length - 1].pagina - sorted[0].pagina)
  }

  const pagesPerDay =
    pagesRead > 0 ? Math.round((pagesRead / daysReading) * 10) / 10 : null

  const pagesLeft =
    book.paginas > 0
      ? Math.max(0, book.paginas - book.pagina_atual)
      : 0

  let estimatedFinish: string | null = null
  if (
    book.status !== 'lidos' &&
    pagesLeft > 0 &&
    pagesPerDay &&
    pagesPerDay > 0
  ) {
    const daysNeeded = Math.ceil(pagesLeft / pagesPerDay)
    const finish = new Date(dayMs(today) + (daysNeeded - 1) * 86_400_000)
    estimatedFinish = finish.toISOString().slice(0, 10)
  }

  return { daysReading, pagesLeft, pagesPerDay, estimatedFinish }
}