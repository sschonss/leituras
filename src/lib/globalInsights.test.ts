import { describe, expect, it } from 'vitest'
import {
  computeGlobalInsights,
  bestReadingStreak,
  booksFinishedPerMonthAll,
} from './globalInsights'
import { createBook } from './bookFactory'
import type { ProgressEntry } from '../types/book'

describe('global insights', () => {
  it('agrega métricas globais', () => {
    const books = [
      createBook({
        id: '1',
        titulo: 'A',
        autores: 'X',
        status: 'lendo',
        pagina_atual: 40,
        paginas: 100,
        inicio: '2026-01-01',
      }),
      createBook({
        id: '2',
        titulo: 'B',
        autores: 'Y',
        status: 'lidos',
        paginas: 300,
        pagina_atual: 300,
        inicio: '2025-12-01',
        fim: '2025-12-10',
      }),
    ]
    const progress: ProgressEntry[] = [
      { id: 'p1', livro_id: '1', pagina: 10, data: '2026-01-01T10:00:00.000Z' },
      { id: 'p2', livro_id: '1', pagina: 40, data: '2026-01-02T10:00:00.000Z' },
    ]
    const g = computeGlobalInsights(books, progress)
    expect(g.totalBooks).toBe(2)
    expect(g.readingNow).toBe(1)
    expect(g.completed).toBe(1)
    expect(g.avgDaysToFinish).toBe(10)
    expect(g.longestBook?.paginas).toBe(300)
  })

  it('melhor sequência em dias consecutivos', () => {
    const progress: ProgressEntry[] = [
      { id: '1', livro_id: 'a', pagina: 1, data: '2026-01-01T12:00:00.000Z' },
      { id: '2', livro_id: 'a', pagina: 2, data: '2026-01-02T12:00:00.000Z' },
      { id: '3', livro_id: 'a', pagina: 3, data: '2026-01-03T12:00:00.000Z' },
    ]
    expect(bestReadingStreak(progress)).toBe(3)
  })

  it('livros por mês', () => {
    const books = [
      createBook({
        id: '1',
        titulo: 'A',
        autores: 'A',
        status: 'lidos',
        fim: '2026-03-15',
      }),
      createBook({
        id: '2',
        titulo: 'B',
        autores: 'B',
        status: 'lidos',
        fim: '2026-03-20',
      }),
    ]
    expect(booksFinishedPerMonthAll(books)).toEqual([
      { month: '2026-03', count: 2 },
    ])
  })
})