import { describe, expect, it } from 'vitest'
import { booksToCsv, mergeImportedBooks, parseBooksCsv } from './csvBooks'
import { createBook } from './bookFactory'

describe('csvBooks', () => {
  it('roundtrips sheet columns', () => {
    const book = createBook({
      id: 'abc',
      isbn: '9788535914840',
      titulo: 'Dom',
      autores: 'Machado',
      status: 'lidos',
      nota: 5,
    })
    const csv = booksToCsv([book])
    const parsed = parseBooksCsv(csv)
    expect(parsed[0].id).toBe('abc')
    expect(parsed[0].titulo).toBe('Dom')
    expect(parsed[0].nota).toBe(5)
  })

  it('merges by isbn when id differs', () => {
    const local = [createBook({ id: 'l1', isbn: '9780001', titulo: 'A' })]
    const incoming = [createBook({ id: 'l2', isbn: '9780001', titulo: 'A novo' })]
    const merged = mergeImportedBooks(local, incoming)
    expect(merged).toHaveLength(1)
    expect(merged[0].id).toBe('l1')
    expect(merged[0].titulo).toBe('A novo')
  })
})