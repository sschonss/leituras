export function formatReadingDateLabel(iso: string | undefined): string {
  if (!iso?.slice(0, 10)) return '—'
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number)
  const date = new Date(Date.UTC(y, m - 1, d))
  const dayMonth = date.toLocaleDateString('pt-BR', {
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  })
  return dayMonth.replace('.', '').replace(/\s+de\s+/g, ' de ')
}