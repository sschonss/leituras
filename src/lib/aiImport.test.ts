import { describe, expect, it } from 'vitest'
import {
  buildAiPrompt,
  decodeImportParam,
  encodeImportParam,
  parseAiJson,
} from './aiImport'

describe('aiImport', () => {
  it('builds prompt with title and isbn', () => {
    const p = buildAiPrompt('Duna', '9788532511013')
    expect(p).toContain('Duna')
    expect(p).toContain('9788532511013')
  })

  it('parses single book json', () => {
    const books = parseAiJson(
      JSON.stringify({ titulo: 'Teste', autores: ['A'], paginas: 10 }),
    )
    expect(books).toHaveLength(1)
    expect(books[0].titulo).toBe('Teste')
    expect(books[0].autores).toBe('A')
  })

  it('roundtrips import param', () => {
    const encoded = encodeImportParam({ titulo: 'Livro', isbn: '123' })
    const decoded = decodeImportParam(encoded)
    expect(decoded[0].titulo).toBe('Livro')
  })
})