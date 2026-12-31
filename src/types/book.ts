export type BookStatus = 'lendo' | 'proximas' | 'quero_ler' | 'lidos'

export interface Book {
  id: string
  isbn: string
  titulo: string
  autores: string
  capa: string
  paginas: number
  editora: string
  publicado_em: string
  idioma: string
  categorias: string
  descricao: string
  status: BookStatus
  ordem: number
  pagina_atual: number
  nota: number | null
  resenha: string
  inicio: string
  fim: string
  criado_em: string
  atualizado_em: string
}

export interface ProgressEntry {
  id: string
  livro_id: string
  pagina: number
  data: string
}

export const BOOK_STATUSES: BookStatus[] = [
  'lendo',
  'proximas',
  'quero_ler',
  'lidos',
]

export const STATUS_LABELS: Record<BookStatus, string> = {
  lendo: 'Lendo',
  proximas: 'Próximas leituras',
  quero_ler: 'Quero ler',
  lidos: 'Lidos',
}