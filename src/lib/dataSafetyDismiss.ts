import type { Book } from '../types/book'

const STORAGE_KEY = 'leituras_data_safety_banner'

interface BannerDismissState {
  until: number
  fingerprint: string
}

export function libraryDataFingerprint(books: Book[]): string {
  const pages = books.reduce((sum, b) => sum + b.pagina_atual, 0)
  return `${books.length}:${pages}`
}

function loadState(): BannerDismissState | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    return JSON.parse(raw) as BannerDismissState
  } catch {
    return null
  }
}

function saveState(state: BannerDismissState): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
}

export function shouldShowDataSafetyBanner(books: Book[]): boolean {
  const fp = libraryDataFingerprint(books)
  const state = loadState()
  if (!state) return true
  if (fp !== state.fingerprint) return true
  return Date.now() > state.until
}

export function dismissDataSafetyBanner(books: Book[]): void {
  const fp = libraryDataFingerprint(books)
  saveState({
    fingerprint: fp,
    until: Date.now() + 7 * 86_400_000,
  })
}