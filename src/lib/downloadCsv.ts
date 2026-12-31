import type { Book } from '../types/book'
import { booksToCsv } from './csvBooks'

export function downloadBooksCsv(books: Book[]) {
  const blob = new Blob([booksToCsv(books)], {
    type: 'text/csv;charset=utf-8',
  })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  const stamp = new Date().toISOString().slice(0, 10)
  a.href = url
  a.download = `leituras-${stamp}.csv`
  a.click()
  URL.revokeObjectURL(url)
}