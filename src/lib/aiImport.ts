import {
  bookImportPayloadSchema,
  normalizeAuthors,
  normalizeCategories,
  type BookImportInput,
} from '../schema/book'
import { createBook } from './bookFactory'
import type { Book } from '../types/book'

const SCHEMA_DOC = `{
  "titulo": "string (obrigatório)",
  "autores": "string ou array de strings",
  "isbn": "string opcional",
  "capa": "URL opcional",
  "paginas": "número opcional",
  "editora": "string opcional",
  "publicado_em": "YYYY-MM-DD ou ano opcional",
  "idioma": "pt, en, etc.",
  "categorias": "string ou array",
  "descricao": "string opcional",
  "status": "lendo | proximas | quero_ler | lidos (opcional, padrão quero_ler)"
}`

export function buildAiPrompt(titulo: string, isbn: string): string {
  const parts = [
    'Você é um assistente bibliográfico. Retorne APENAS JSON válido, sem markdown.',
    'Um único livro como objeto ou vários livros como array, neste esquema:',
    SCHEMA_DOC,
  ]
  if (titulo) parts.push(`Título informado: ${titulo}`)
  if (isbn) parts.push(`ISBN informado: ${isbn}`)
  parts.push('Preencha todos os campos que encontrar com dados confiáveis.')
  return parts.join('\n')
}

export function parseAiJson(text: string): Book[] {
  const trimmed = text.trim()
  const jsonStart = trimmed.indexOf('[') >= 0 && (trimmed.indexOf('[') < trimmed.indexOf('{') || trimmed.indexOf('{') < 0)
    ? trimmed.indexOf('[')
    : trimmed.indexOf('{')
  const slice = jsonStart >= 0 ? trimmed.slice(jsonStart) : trimmed
  const parsed = JSON.parse(slice)
  const validated = bookImportPayloadSchema.parse(parsed)
  const items = Array.isArray(validated) ? validated : [validated]
  return items.map(importInputToBook)
}

export function importInputToBook(input: BookImportInput): Book {
  return createBook({
    titulo: input.titulo,
    isbn: input.isbn,
    autores: normalizeAuthors(input.autores),
    capa: input.capa,
    paginas: input.paginas,
    editora: input.editora,
    publicado_em: input.publicado_em,
    idioma: input.idioma,
    categorias: normalizeCategories(input.categorias),
    descricao: input.descricao,
    status: input.status,
    ordem: input.ordem,
    pagina_atual: input.pagina_atual,
    nota: input.nota,
    resenha: input.resenha,
    inicio: input.inicio,
    fim: input.fim,
    id: input.id,
  })
}

export function decodeImportParam(dados: string): Book[] {
  const normalized = dados.replace(/-/g, '+').replace(/_/g, '/')
  const padded = normalized + '='.repeat((4 - (normalized.length % 4)) % 4)
  const json = decodeURIComponent(
    Array.from(atob(padded))
      .map((c) => `%${`00${c.charCodeAt(0).toString(16)}`.slice(-2)}`)
      .join(''),
  )
  const parsed = JSON.parse(json)
  const validated = bookImportPayloadSchema.parse(parsed)
  const items = Array.isArray(validated) ? validated : [validated]
  return items.map(importInputToBook)
}

export function encodeImportParam(
  books: Partial<BookImportInput> | Partial<BookImportInput>[],
): string {
  const json = JSON.stringify(books)
  const b64 = btoa(unescape(encodeURIComponent(json)))
  return b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}