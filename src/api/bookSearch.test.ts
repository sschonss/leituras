import { describe, expect, it } from 'vitest'
import fixture from '../test/fixtures/google-volume.json'
import { GoogleBooksQuotaError } from './googleBooks'
import { mergeVolumeResults, searchVolumes } from './bookSearch'
import type { VolumeResult } from './googleBooks'

describe('bookSearch', () => {
  it('falls back to Open Library when Google returns 429', async () => {
    const fetchImpl: typeof fetch = async (input) => {
      const url = String(input)
      if (url.includes('googleapis.com')) {
        return new Response('quota', { status: 429 })
      }
      return new Response(
        JSON.stringify({
          docs: [
            {
              title: 'OL Livro',
              author_name: ['Autor OL'],
              isbn: ['9780000000001'],
            },
          ],
        }),
        { status: 200 },
      )
    }
    const hits = await searchVolumes('teste ol', fetchImpl)
    expect(hits[0].titulo).toBe('OL Livro')
  })

  it('merges google and open library by isbn', () => {
    const g: VolumeResult = {
      id: 'g1',
      titulo: 'T',
      autores: 'A',
      capa: '',
      paginas: 0,
      editora: '',
      publicado_em: '',
      idioma: '',
      categorias: '',
      descricao: 'sinopse',
      isbn: '9788535914840',
    }
    const o: VolumeResult = {
      id: 'ol1',
      titulo: 'T',
      autores: '',
      capa: 'https://covers.openlibrary.org/b/id/1-L.jpg',
      paginas: 200,
      editora: 'Ed',
      publicado_em: '2020',
      idioma: '',
      categorias: '',
      descricao: '',
      isbn: '9788535914840',
    }
    const merged = mergeVolumeResults([g], [o])
    expect(merged).toHaveLength(1)
    expect(merged[0].capa).toContain('openlibrary')
    expect(merged[0].descricao).toBe('sinopse')
    expect(merged[0].paginas).toBe(200)
  })

  it('exposes quota error type', () => {
    expect(new GoogleBooksQuotaError().name).toBe('GoogleBooksQuotaError')
  })

  it('does not wait for a slow Open Library response when Google succeeds', async () => {
    const fetchImpl: typeof fetch = async (input) => {
      const url = String(input)
      if (url.includes('googleapis.com')) {
        return new Response(JSON.stringify(fixture), { status: 200 })
      }
      await new Promise((resolve) => setTimeout(resolve, 30_000))
      return new Response(JSON.stringify({ docs: [] }), { status: 200 })
    }
    const start = Date.now()
    const hits = await searchVolumes('livro', fetchImpl)
    expect(hits[0].titulo).toBe('Livro Teste')
    expect(Date.now() - start).toBeLessThan(4_800)
  }, 8_000)

  it('uses google when healthy', async () => {
    const fetchImpl: typeof fetch = async (input) => {
      const url = String(input)
      if (url.includes('googleapis.com')) {
        return new Response(JSON.stringify(fixture), { status: 200 })
      }
      return new Response(JSON.stringify({ docs: [] }), { status: 200 })
    }
    const hits = await searchVolumes('livro', fetchImpl)
    expect(hits[0].titulo).toBe('Livro Teste')
  })
})