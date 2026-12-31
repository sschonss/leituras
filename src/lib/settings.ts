const URL_KEY = 'leituras_sync_url'
const TOKEN_KEY = 'leituras_sync_token'

export interface SyncSettings {
  url: string
  token: string
}

export function loadSyncSettings(): SyncSettings {
  return {
    url: localStorage.getItem(URL_KEY) ?? '',
    token: localStorage.getItem(TOKEN_KEY) ?? '',
  }
}

export function saveSyncSettings(settings: SyncSettings): void {
  localStorage.setItem(URL_KEY, settings.url.trim())
  localStorage.setItem(TOKEN_KEY, settings.token.trim())
}

export function hasSyncConfigured(settings: SyncSettings): boolean {
  return Boolean(settings.url && settings.token)
}