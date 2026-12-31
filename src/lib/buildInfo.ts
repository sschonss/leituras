const sha =
  import.meta.env.VITE_APP_VERSION?.trim() ||
  import.meta.env.VITE_E2E_BUILD_ID?.trim() ||
  'dev'

const builtAtRaw = import.meta.env.VITE_APP_BUILD_TIME?.trim() || ''

export const APP_VERSION = sha

export function formatBuildDate(iso: string = builtAtRaw): string {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  return new Intl.DateTimeFormat('pt-BR', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(d)
}

export const APP_BUILD_TIME_ISO = builtAtRaw
export const APP_BUILD_LABEL = formatBuildDate()

export const E2E_BUILD_MARKER =
  import.meta.env.VITE_E2E_BUILD_ID?.trim() || APP_VERSION