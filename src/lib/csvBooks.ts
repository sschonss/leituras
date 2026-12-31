import type { Book, BookStatus } from '../types/book'
import { createBook, nowIso } from './bookFactory'
import { BOOK_STATUSES } from '../types/book'

export const CSV_COLUMNS = [
  'id',
  'isbn',
  'titulo',
  'autores',
  'capa',
  'paginas',
  'editora',
  'publicado_em',
  'idioma',
  'categorias',
  'descricao',
  'status',
  'ordem',
  'pagina_atual',
  'nota',
  'resenha',
  'inicio',
  'fim',
  'criado_em',
  'atualizado_em',
] as const

function escapeCell(value: string): string {
  if (/[",\n\r]/.test(value)) return `"${value.replace(/"/g, '""')}"`
  return value
}

export function booksToCsv(books: Book[]): string {
  const header = CSV_COLUMNS.join(',')
  const rows = books.map((b) =>
    CSV_COLUMNS.map((col) => {
      const raw = b[col]
      if (raw === null || raw === undefined) return ''
      if (typeof raw === 'number') return String(raw)
      return escapeCell(String(raw))
    }).join(','),
  )
  return [header, ...rows].join('\n')
}

function parseCsvLine(line: string): string[] {
  const out: string[] = []
  let cur = ''
  let inQuotes = false
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i]
    if (inQuotes) {
      if (ch === '"' && line[i + 1] === '"') {
        cur += '"'
        i += 1
      } else if (ch === '"') inQuotes = false
      else cur += ch
    } else if (ch === '"') inQuotes = true
    else if (ch === ',') {
      out.push(cur)
      cur = ''
    } else cur += ch
  }
  out.push(cur)
  return out
}

export function parseBooksCsv(text: string): Book[] {
  const lines = text.trim().split(/\r?\n/)
  if (lines.length < 2) return []
  const header = parseCsvLine(lines[0])
  const idx = (name: string) => header.indexOf(name)
  const books: Book[] = []
  for (let li = 1; li < lines.length; li += 1) {
    if (!lines[li].trim()) continue
    const cells = parseCsvLine(lines[li])
    const get = (name: string) => cells[idx(name)] ?? ''
    const status = get('status') as BookStatus
    const st = BOOK_STATUSES.includes(status) ? status : 'quero_ler'
    const notaRaw = get('nota')
    const nota = notaRaw ? Number(notaRaw) : null
    books.push(
      createBook({
        id: get('id') || undefined,
        isbn: get('isbn'),
        titulo: get('titulo'),
        autores: get('autores'),
        capa: get('capa'),
        paginas: Number(get('paginas')) || 0,
        editora: get('editora'),
        publicado_em: get('publicado_em'),
        idioma: get('idioma'),
        categorias: get('categorias'),
        descricao: get('descricao'),
        status: st,
        ordem: Number(get('ordem')) || 0,
        pagina_atual: Number(get('pagina_atual')) || 0,
        nota: nota && !Number.isNaN(nota) ? nota : null,
        resenha: get('resenha'),
        inicio: get('inicio'),
        fim: get('fim'),
        criado_em: get('criado_em') || nowIso(),
        atualizado_em: get('atualizado_em') || nowIso(),
      }),
    )
  }
  return books
}

export function mergeImportedBooks(local: Book[], incoming: Book[]): Book[] {
  const byId = new Map(local.map((b) => [b.id, b]))
  const byIsbn = new Map(
    local.filter((b) => b.isbn).map((b) => [b.isbn.replace(/\D/g, ''), b]),
  )
  for (const book of incoming) {
    const isbnKey = book.isbn.replace(/\D/g, '')
    const existing =
      byId.get(book.id) || (isbnKey ? byIsbn.get(isbnKey) : undefined)
    if (existing) {
      byId.set(existing.id, { ...existing, ...book, id: existing.id })
    } else {
      byId.set(book.id, book)
      if (isbnKey) byIsbn.set(isbnKey, book)
    }
  }
  return [...byId.values()]
}