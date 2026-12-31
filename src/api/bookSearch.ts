import {
  searchGoogleBooks,
  type VolumeResult,
  GoogleBooksQuotaError,
} from './googleBooks'
import { enrichVolume, searchOpenLibrary } from './openLibrary'

export { GoogleBooksQuotaError }

function volumeKey(v: VolumeResult): string {
  const isbn = v.isbn.replace(/\D/g, '')
  if (isbn) return `isbn:${isbn}`
  return `t:${v.titulo.trim().toLowerCase()}`
}

export function mergeVolumeResults(
  a: VolumeResult[],
  b: VolumeResult[],
): VolumeResult[] {
  const map = new Map<string, VolumeResult>()
  for (const v of [...a, ...b]) {
    const key = volumeKey(v)
    const prev = map.get(key)
    map.set(key, prev ? enrichVolume(prev, v) : v)
  }
  return [...map.values()]
}

export async function searchVolumes(
  query: string,
  fetchImpl: typeof fetch = fetch,
): Promise<VolumeResult[]> {
  const term = query.trim()
  if (!term) return []

  let google: VolumeResult[] = []
  let googleError = false

  const openLibTask = searchOpenLibrary(term, fetchImpl)

  try {
    google = await searchGoogleBooks(term, fetchImpl)
  } catch {
    googleError = true
  }

  if (googleError || google.length === 0) {
    return openLibTask
  }

  const openLib = await Promise.race([
    openLibTask,
    new Promise<VolumeResult[]>((resolve) => {
      globalThis.setTimeout(() => resolve([]), 4_000)
    }),
  ])

  if (openLib.length === 0) return google
  return mergeVolumeResults(google, openLib)
}