import { describe, expect, it } from 'vitest'
import fixture from '../test/fixtures/google-volume.json'
import {
  GoogleBooksQuotaError,
  mapGoogleVolume,
  searchGoogleBooks,
} from './googleBooks'

describe('googleBooks', () => {
  it('maps volume fields', () => {
    const item = fixture.items[0]
    const mapped = mapGoogleVolume(item)
    expect(mapped.titulo).toBe('Livro Teste')
    expect(mapped.isbn).toBe('9788535914840')
    expect(mapped.capa).toMatch(/^https:/)
    expect(mapped.autores).toContain('Autor A')
  })

  it('throws on quota exceeded', async () => {
    const fetchImpl: typeof fetch = async () =>
      new Response('quota', { status: 429 })
    await expect(searchGoogleBooks('x', fetchImpl)).rejects.toBeInstanceOf(
      GoogleBooksQuotaError,
    )
  })

  it('searches with fixture fetch', async () => {
    const fetchImpl: typeof fetch = async () =>
      new Response(JSON.stringify(fixture), { status: 200 })
    const results = await searchGoogleBooks('teste', fetchImpl)
    expect(results[0].paginas).toBe(200)
  })
})