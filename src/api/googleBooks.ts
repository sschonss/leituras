import { loadAppSettings } from '../lib/appSettings'
import { pickCoverUrl } from '../lib/coverMatch'
import { fetchWithTimeout } from './fetchWithTimeout'

export interface VolumeResult {
  id: string
  titulo: string
  autores: string
  capa: string
  paginas: number
  editora: string
  publicado_em: string
  idioma: string
  categorias: string
  descricao: string
  isbn: string
}

export class GoogleBooksQuotaError extends Error {
  override name = 'GoogleBooksQuotaError'
}

interface GoogleVolume {
  id?: string
  volumeInfo?: {
    title?: string
    authors?: string[]
    imageLinks?: { thumbnail?: string; smallThumbnail?: string }
    pageCount?: number
    publisher?: string
    publishedDate?: string
    language?: string
    categories?: string[]
    description?: string
    industryIdentifiers?: { type?: string; identifier?: string }[]
  }
}

function pickIsbn(ids: GoogleVolume['volumeInfo']): string {
  const list = ids?.industryIdentifiers ?? []
  const isbn13 = list.find((i) => i.type === 'ISBN_13')?.identifier
  const isbn10 = list.find((i) => i.type === 'ISBN_10')?.identifier
  return isbn13 ?? isbn10 ?? ''
}

function upgradeCover(url: string): string {
  if (!url) return ''
  return url.replace('http://', 'https://').replace('&zoom=1', '').replace('zoom=1', 'zoom=0')
}

export function mapGoogleVolume(item: GoogleVolume): VolumeResult {
  const v = item.volumeInfo ?? {}
  const thumb = v.imageLinks?.thumbnail ?? v.imageLinks?.smallThumbnail ?? ''
  const titulo = v.title ?? ''
  const autores = (v.authors ?? []).join(', ')
  const capa = pickCoverUrl(
    titulo,
    autores,
    upgradeCover(thumb),
    titulo,
    autores,
  )
  return {
    id: item.id ?? pickIsbn(v) ?? v.title ?? '',
    titulo,
    autores,
    capa,
    paginas: v.pageCount ?? 0,
    editora: v.publisher ?? '',
    publicado_em: v.publishedDate ?? '',
    idioma: v.language ?? '',
    categorias: (v.categories ?? []).join(', '),
    descricao: v.description ?? '',
    isbn: pickIsbn(v),
  }
}

export async function searchGoogleBooks(
  query: string,
  fetchImpl: typeof fetch = fetch,
): Promise<VolumeResult[]> {
  if (import.meta.env.VITE_E2E === 'true') {
    const { default: fixture } = await import('../test/fixtures/google-volume.json')
    return ((fixture as { items?: GoogleVolume[] }).items ?? []).map(mapGoogleVolume)
  }
  const q = encodeURIComponent(query.trim())
  if (!q) return []
  const key = loadAppSettings().googleBooksApiKey
  const keyParam = key ? `&key=${encodeURIComponent(key)}` : ''
  const url = `https://www.googleapis.com/books/v1/volumes?q=${q}&maxResults=12&langRestrict=pt${keyParam}`
  let res: Response
  try {
    res = await fetchWithTimeout(url, undefined, fetchImpl)
  } catch {
    throw new GoogleBooksQuotaError()
  }
  if (res.status === 429) throw new GoogleBooksQuotaError()
  if (!res.ok) throw new Error(`google-books-${res.status}`)
  const data = (await res.json()) as { items?: GoogleVolume[] }
  return (data.items ?? []).map(mapGoogleVolume).filter((v) => v.titulo)
}

export async function fetchGoogleByIsbn(
  isbn: string,
  fetchImpl: typeof fetch = fetch,
): Promise<VolumeResult | null> {
  const hits = await searchGoogleBooks(`isbn:${isbn}`, fetchImpl)
  return hits[0] ?? null
}