import { describe, expect, it } from 'vitest'
import { computeStats, readingStreak } from './stats'
import { createBook } from './bookFactory'

describe('stats', () => {
  it('counts books finished in year', () => {
    const books = [
      createBook({
        status: 'lidos',
        fim: '2026-03-01',
        paginas: 100,
        nota: 4,
      }),
      createBook({
        status: 'lidos',
        fim: '2025-12-01',
        paginas: 50,
        nota: 5,
      }),
    ]
    const stats = computeStats(books, [], 2026)
    expect(stats.lidosAno).toBe(1)
    expect(stats.paginasAno).toBe(100)
    expect(stats.notaMedia).toBe(4.5)
  })

  it('computes streak from progress dates', () => {
    const streak = readingStreak(
      [
        { id: '1', livro_id: 'b', pagina: 1, data: '2026-01-03T10:00:00.000Z' },
        { id: '2', livro_id: 'b', pagina: 2, data: '2026-01-02T10:00:00.000Z' },
      ],
      '2026-01-03',
    )
    expect(streak).toBe(2)
  })
})