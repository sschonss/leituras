function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function tokens(value: string): Set<string> {
  return new Set(normalizeText(value).split(' ').filter(Boolean))
}

export function titleSimilarity(a: string, b: string): number {
  const ta = tokens(a)
  const tb = tokens(b)
  if (ta.size === 0 || tb.size === 0) return 0
  let overlap = 0
  for (const t of ta) if (tb.has(t)) overlap += 1
  return overlap / Math.max(ta.size, tb.size)
}

const TITLE_THRESHOLD = 0.42

export function coverMatchesBook(
  bookTitle: string,
  bookAuthors: string,
  sourceTitle: string,
  sourceAuthors = '',
): boolean {
  const titleScore = titleSimilarity(bookTitle, sourceTitle)
  if (titleScore < TITLE_THRESHOLD) return false
  if (!bookAuthors.trim() || !sourceAuthors.trim()) return true
  const authorScore = titleSimilarity(bookAuthors, sourceAuthors)
  return authorScore >= 0.25 || titleScore >= 0.55
}

export function pickCoverUrl(
  bookTitle: string,
  bookAuthors: string,
  capa: string,
  sourceTitle: string,
  sourceAuthors = '',
): string {
  if (!capa) return ''
  if (coverMatchesBook(bookTitle, bookAuthors, sourceTitle, sourceAuthors)) {
    return capa
  }
  return ''
}