import type { VolumeResult } from './googleBooks'

interface OlDoc {
  title?: string
  author_name?: string[]
  cover_i?: number
  number_of_pages_median?: number
  publisher?: string[]
  first_publish_year?: number
  language?: string[]
  subject?: string[]
  isbn?: string[]
}

function olCover(coverId?: number): string {
  if (!coverId) return ''
  return `https://covers.openlibrary.org/b/id/${coverId}-L.jpg`
}

export function mapOpenLibraryDoc(doc: OlDoc): VolumeResult {
  const isbn = doc.isbn?.[0] ?? ''
  return {
    id: `ol-${isbn || doc.title}`,
    titulo: doc.title ?? '',
    autores: (doc.author_name ?? []).join(', '),
    capa: olCover(doc.cover_i),
    paginas: doc.number_of_pages_median ?? 0,
    editora: (doc.publisher ?? [])[0] ?? '',
    publicado_em: doc.first_publish_year ? String(doc.first_publish_year) : '',
    idioma: (doc.language ?? [])[0] ?? '',
    categorias: (doc.subject ?? []).slice(0, 5).join(', '),
    descricao: '',
    isbn,
  }
}

export async function searchOpenLibrary(
  query: string,
  fetchImpl: typeof fetch = fetch,
): Promise<VolumeResult[]> {
  const q = encodeURIComponent(query.trim())
  if (!q) return []
  const url = `https://openlibrary.org/search.json?q=${q}&limit=12`
  const res = await fetchImpl(url)
  if (!res.ok) return []
  const data = (await res.json()) as { docs?: OlDoc[] }
  return (data.docs ?? []).map(mapOpenLibraryDoc).filter((v) => v.titulo)
}

export async function fetchOpenLibraryByIsbn(
  isbn: string,
  fetchImpl: typeof fetch = fetch,
): Promise<VolumeResult | null> {
  const url = `https://openlibrary.org/isbn/${encodeURIComponent(isbn)}.json`
  const res = await fetchImpl(url)
  if (!res.ok) return null
  const data = (await res.json()) as {
    title?: string
    publishers?: string[]
    number_of_pages?: number
    publish_date?: string
  }
  const coversRes = await fetchImpl(
    `https://covers.openlibrary.org/b/isbn/${encodeURIComponent(isbn)}-L.jpg`,
  )
  const capa = coversRes.ok
    ? `https://covers.openlibrary.org/b/isbn/${encodeURIComponent(isbn)}-L.jpg`
    : ''
  return {
    id: `ol-isbn-${isbn}`,
    titulo: data.title ?? '',
    autores: '',
    capa,
    paginas: data.number_of_pages ?? 0,
    editora: (data.publishers ?? [])[0] ?? '',
    publicado_em: data.publish_date ?? '',
    idioma: '',
    categorias: '',
    descricao: '',
    isbn,
  }
}

export function enrichVolume(
  base: VolumeResult,
  fallback: VolumeResult | null,
): VolumeResult {
  if (!fallback) return base
  return {
    ...base,
    capa: base.capa || fallback.capa,
    paginas: base.paginas || fallback.paginas,
    editora: base.editora || fallback.editora,
    publicado_em: base.publicado_em || fallback.publicado_em,
    idioma: base.idioma || fallback.idioma,
    categorias: base.categorias || fallback.categorias,
    autores: base.autores || fallback.autores,
    descricao: base.descricao || fallback.descricao,
    isbn: base.isbn || fallback.isbn,
  }
}