import { describe, expect, it, beforeEach } from 'vitest'
import { createBook } from './bookFactory'
import {
  dismissDataSafetyBanner,
  libraryDataFingerprint,
  shouldShowDataSafetyBanner,
} from './dataSafetyDismiss'

describe('dataSafetyDismiss', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('reaparece quando a biblioteca muda bastante', () => {
    const books = [
      createBook({ id: '1', titulo: 'A', autores: 'X', pagina_atual: 10 }),
    ]
    dismissDataSafetyBanner(books)
    expect(shouldShowDataSafetyBanner(books)).toBe(false)
    const changed = [
      ...books,
      createBook({ id: '2', titulo: 'B', autores: 'Y', pagina_atual: 40 }),
    ]
    expect(libraryDataFingerprint(changed)).not.toBe(
      libraryDataFingerprint(books),
    )
    expect(shouldShowDataSafetyBanner(changed)).toBe(true)
  })
})