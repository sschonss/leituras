import { describe, expect, it } from 'vitest'
import { computeBookInsights } from './bookInsights'
import { createBook } from './bookFactory'
import type { ProgressEntry } from '../types/book'

describe('computeBookInsights', () => {
  it('calcula páginas restantes e previsão', () => {
    const book = createBook({
      id: 'b1',
      titulo: 'T',
      autores: 'A',
      status: 'lendo',
      paginas: 200,
      pagina_atual: 100,
      inicio: '2026-01-01',
    })
    const history: ProgressEntry[] = [
      { id: '1', livro_id: 'b1', pagina: 50, data: '2026-01-01T12:00:00.000Z' },
      { id: '2', livro_id: 'b1', pagina: 100, data: '2026-01-05T12:00:00.000Z' },
    ]
    const insight = computeBookInsights(book, history, '2026-01-05')
    expect(insight.pagesLeft).toBe(100)
    expect(insight.daysReading).toBeGreaterThan(0)
    expect(insight.pagesPerDay).toBeGreaterThan(0)
    expect(insight.estimatedFinish).toMatch(/^\d{4}-\d{2}-\d{2}$/)
  })
})