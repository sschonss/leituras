import { describe, expect, it } from 'vitest'
import { mergeBooks, reconcileAfterPull } from './merge'
import { createBook } from './bookFactory'

describe('mergeBooks', () => {
  it('keeps newer atualizado_em', () => {
    const a = createBook({
      id: '1',
      titulo: 'Antigo',
      atualizado_em: '2020-01-01T00:00:00.000Z',
    })
    const b = createBook({
      id: '1',
      titulo: 'Novo',
      atualizado_em: '2021-01-01T00:00:00.000Z',
    })
    const merged = mergeBooks([a], [b])
    expect(merged).toHaveLength(1)
    expect(merged[0].titulo).toBe('Novo')
  })
})

describe('reconcileAfterPull', () => {
  it('applies pending upserts over remote', () => {
    const local = [
      createBook({ id: '1', titulo: 'Local', atualizado_em: '2020-01-01T00:00:00.000Z' }),
    ]
    const remote = [
      createBook({ id: '1', titulo: 'Remoto', atualizado_em: '2021-01-01T00:00:00.000Z' }),
    ]
    const outbox = [
      {
        type: 'upsertBook' as const,
        book: createBook({
          id: '1',
          titulo: 'Pendente',
          atualizado_em: '2022-01-01T00:00:00.000Z',
        }),
      },
    ]
    const result = reconcileAfterPull(local, remote, outbox)
    expect(result[0].titulo).toBe('Pendente')
  })
})