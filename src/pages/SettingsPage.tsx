import { useEffect, useState } from 'react'
import {
  Page,
  List,
  ListInput,
  Button,
  Block,
  Toast,
} from 'konsta/react'
import {
  hasSyncConfigured,
  loadSyncSettings,
  saveSyncSettings,
} from '../lib/settings'
import { testConnection } from '../sync/client'
import { useBooksContext } from '../context/BooksContext'
import { runSync as runSyncEngine } from '../sync/engine'
import { PageNavbar } from '../components/PageNavbar'

export function SettingsPage() {
  const { refresh } = useBooksContext()
  const [url, setUrl] = useState(() => loadSyncSettings().url)
  const [token, setToken] = useState(() => loadSyncSettings().token)
  const [toast, setToast] = useState('')
  useEffect(() => {
    if (!toast) return
    const t = window.setTimeout(() => setToast(''), 2500)
    return () => window.clearTimeout(t)
  }, [toast])

  const save = () => {
    saveSyncSettings({ url, token })
    setToast('Salvo')
  }

  const test = async () => {
    saveSyncSettings({ url, token })
    if (!hasSyncConfigured({ url, token })) {
      setToast('Informe URL e token')
      return
    }
    try {
      const ok = await testConnection(url, token)
      setToast(ok ? 'Conexão OK' : 'Falha na conexão')
    } catch {
      setToast('Erro ao testar')
    }
  }

  const syncNow = async () => {
    saveSyncSettings({ url, token })
    await runSyncEngine()
    await refresh()
    setToast('Sincronizado')
  }

  return (
    <Page>
      <PageNavbar large title="Ajustes" subtitle="Sync e planilha" />
      <Block className="px-4 text-sm opacity-70">
        O app funciona offline sem configurar a planilha. URL e token ficam apenas neste
        dispositivo.
      </Block>
      <List strongIos inset outlineIos>
        <ListInput
          label="URL do Apps Script"
          inputId="sync-url"
          type="url"
          placeholder="https://script.google.com/..."
          value={url}
          onInput={(e) => setUrl(e.target.value)}
        />
        <ListInput
          label="Token secreto"
          inputId="sync-token"
          type="password"
          value={token}
          onInput={(e) => setToken(e.target.value)}
        />
      </List>
      <Block className="flex flex-col gap-2 px-4">
        <Button large rounded onClick={save}>
          Salvar
        </Button>
        <Button large rounded outline onClick={test}>
          Testar conexão
        </Button>
        <Button large rounded outline onClick={syncNow}>
          Sincronizar agora
        </Button>
      </Block>
      <Toast opened={Boolean(toast)}>{toast}</Toast>
    </Page>
  )
}