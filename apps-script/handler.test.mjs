import { describe, expect, it } from 'vitest'
import { createSheetMock, handleRequest } from './handler.mjs'

const TOKEN = 'test-token'

describe('apps-script handler', () => {
  it('lists empty sheets', () => {
    const ss = createSheetMock()
    const res = handleRequest(
      { token: TOKEN, action: 'list' },
      ss,
      TOKEN,
    )
    expect(res.ok).toBe(true)
    expect(res.livros).toEqual([])
  })

  it('upserts and lists a book', () => {
    const ss = createSheetMock()
    const book = {
      id: 'b1',
      isbn: '',
      titulo: 'Livro',
      autores: 'Autor',
      capa: '',
      paginas: 100,
      editora: '',
      publicado_em: '',
      idioma: '',
      categorias: '',
      descricao: '',
      status: 'quero_ler',
      ordem: 1,
      pagina_atual: 0,
      nota: null,
      resenha: '',
      inicio: '',
      fim: '',
      criado_em: '2026-01-01T00:00:00.000Z',
      atualizado_em: '2026-01-01T00:00:00.000Z',
    }
    handleRequest(
      { token: TOKEN, action: 'upsertBook', payload: book },
      ss,
      TOKEN,
    )
    const list = handleRequest({ token: TOKEN, action: 'list' }, ss, TOKEN)
    expect(list.livros).toHaveLength(1)
    expect(list.livros[0].titulo).toBe('Livro')
  })

  it('rejects bad token', () => {
    const ss = createSheetMock()
    const res = handleRequest({ token: 'x', action: 'list' }, ss, TOKEN)
    expect(res.ok).toBe(false)
  })
})