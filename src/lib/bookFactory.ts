import { v4 as uuidv4 } from 'uuid'
import type { Book, BookStatus } from '../types/book'

export function nowIso(): string {
  return new Date().toISOString()
}

export function todayIsoDate(): string {
  return new Date().toISOString().slice(0, 10)
}

export function createBook(partial: Partial<Book> = {}): Book {
  const now = nowIso()
  return {
    id: partial.id ?? uuidv4(),
    isbn: partial.isbn ?? '',
    titulo: partial.titulo ?? '',
    autores: partial.autores ?? '',
    capa: partial.capa ?? '',
    paginas: partial.paginas ?? 0,
    editora: partial.editora ?? '',
    publicado_em: partial.publicado_em ?? '',
    idioma: partial.idioma ?? '',
    categorias: partial.categorias ?? '',
    descricao: partial.descricao ?? '',
    status: partial.status ?? 'quero_ler',
    ordem: partial.ordem ?? Date.now(),
    pagina_atual: partial.pagina_atual ?? 0,
    nota: partial.nota ?? null,
    resenha: partial.resenha ?? '',
    inicio: partial.inicio ?? '',
    fim: partial.fim ?? '',
    criado_em: partial.criado_em ?? now,
    atualizado_em: partial.atualizado_em ?? now,
  }
}

export function applyStatusDates(
  book: Book,
  nextStatus: BookStatus,
  previousStatus: BookStatus,
): Book {
  let inicio = book.inicio
  let fim = book.fim
  if (nextStatus === 'lendo' && !inicio) {
    inicio = todayIsoDate()
  }
  if (nextStatus === 'lidos' && previousStatus !== 'lidos') {
    fim = todayIsoDate()
  }
  if (nextStatus !== 'lidos' && previousStatus === 'lidos') {
    fim = ''
  }
  return { ...book, inicio, fim, status: nextStatus, atualizado_em: nowIso() }
}

export function progressPercent(book: Book): number {
  if (!book.paginas || book.paginas <= 0) return 0
  return Math.min(100, Math.round((book.pagina_atual / book.paginas) * 100))
}