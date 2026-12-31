import { describe, expect, it } from 'vitest'
import { coverMatchesBook, pickCoverUrl } from './coverMatch'

describe('coverMatch', () => {
  it('rejects unrelated cover titles', () => {
    expect(
      coverMatchesBook(
        'Dom Casmurro',
        'Machado de Assis',
        'What If the Polar Ice Caps Melted?',
      ),
    ).toBe(false)
  })

  it('accepts close title match', () => {
    expect(
      coverMatchesBook('O Hobbit', 'J.R.R. Tolkien', 'The Hobbit', 'Tolkien'),
    ).toBe(true)
  })

  it('returns empty when mismatch', () => {
    expect(
      pickCoverUrl(
        'Dom Casmurro',
        'Machado',
        'https://covers.openlibrary.org/b/id/1-L.jpg',
        'Polar Ice',
      ),
    ).toBe('')
  })
})