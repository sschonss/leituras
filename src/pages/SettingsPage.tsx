import { useEffect, useRef, useState } from 'react'
import {
  Page,
  List,
  ListInput,
  ListItem,
  Button,
  Block,
  Toast,
} from 'konsta/react'
import {
  hasSyncConfigured,
  loadSyncSettings,
  saveSyncSettings,
} from '../lib/settings'
import { loadAppSettings, saveAppSettings } from '../lib/appSettings'
import { testConnection } from '../sync/client'
import { useBooksContext } from '../context/BooksContext'
import {
  clearDemoLibrary,
  importBooksLocal,
  runSync as runSyncEngine,
} from '../sync/engine'
import { PageNavbar } from '../components/PageNavbar'
import { SectionHeader } from '../components/SectionHeader'
import { booksToCsv, mergeImportedBooks, parseBooksCsv } from '../lib/csvBooks'
import { getAllBooks } from '../db'
import { hasOnlyDemoBooks } from '../lib/demo'
import {
  APP_BUILD_LABEL,
  APP_BUILD_TIME_ISO,
  APP_VERSION,
} from '../lib/buildInfo'
import { usePwaUpdate } from '../pwa/PwaUpdateProvider'
import { DataSafetyBanner } from '../components/DataSafetyBanner'

export function SettingsPage() {
  const { refresh, books } = useBooksContext()
  const { checkForUpdates, applyUpdate, swEnabled } = usePwaUpdate()
  const [url, setUrl] = useState(() => loadSyncSettings().url)
  const [token, setToken] = useState(() => loadSyncSettings().token)
  const [googleKey, setGoogleKey] = useState(
    () => loadAppSettings().googleBooksApiKey,
  )
  const [yearlyGoal, setYearlyGoal] = useState(
    () => String(loadAppSettings().yearlyGoal),
  )
  const [showDemoClear, setShowDemoClear] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)
  const [toast, setToast] = useState('')
  useEffect(() => {
    if (!toast) return
    const t = window.setTimeout(() => setToast(''), 2500)
    return () => window.clearTimeout(t)
  }, [toast])
  useEffect(() => {
    void hasOnlyDemoBooks().then(setShowDemoClear)
  }, [])

  const save = () => {
    saveSyncSettings({ url, token })
    saveAppSettings({
      googleBooksApiKey: googleKey,
      yearlyGoal: Number(yearlyGoal) || 12,
    })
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
    setShowDemoClear(await hasOnlyDemoBooks())
    setToast('Sincronizado')
  }

  const exportCsv = async () => {
    const books = await getAllBooks()
    const blob = new Blob([booksToCsv(books)], { type: 'text/csv;charset=utf-8' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `leituras-${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
    URL.revokeObjectURL(a.href)
    setToast('CSV exportado')
  }

  const importCsv = async (text: string) => {
    const incoming = parseBooksCsv(text)
    if (incoming.length === 0) {
      setToast('CSV vazio ou inválido')
      return
    }
    const local = await getAllBooks()
    const merged = mergeImportedBooks(local, incoming)
    await importBooksLocal(merged)
    await refresh()
    setShowDemoClear(await hasOnlyDemoBooks())
    setToast(`${incoming.length} livro(s) importado(s)`)
  }

  const clearDemo = async () => {
    await clearDemoLibrary()
    await refresh()
    setShowDemoClear(false)
    setToast('Demonstração removida')
  }

  const checkUpdates = async () => {
    if (!swEnabled) {
      setToast('Atualizações indisponíveis neste modo')
      return
    }
    const result = await checkForUpdates()
    if (result === 'unsupported') {
      setToast('Service worker não disponível')
      return
    }
    if (result === 'ready') {
      await applyUpdate()
      return
    }
    setToast('Você já está na versão mais recente')
  }

  return (
    <Page>
      <PageNavbar large title="Ajustes" subtitle="Sync e dados" />
      <DataSafetyBanner books={books} onExport={() => void exportCsv()} />
      <SectionHeader>Aplicativo</SectionHeader>
      <List strongIos inset outlineIos>
        <ListItem
          title="Verificar atualizações"
          link
          onClick={() => void checkUpdates()}
        />
        <ListItem title="Versão" after={APP_VERSION} />
        <ListItem
          title="Build"
          after={APP_BUILD_LABEL}
          subtitle={APP_BUILD_TIME_ISO ? undefined : '—'}
        />
      </List>
      <Block className="px-4 text-sm opacity-70">
        O app funciona offline sem configurar a planilha. Chaves ficam neste dispositivo.
      </Block>
      <SectionHeader>Google Books</SectionHeader>
      <List strongIos inset outlineIos>
        <ListInput
          label="API key (opcional)"
          type="password"
          placeholder="AIza…"
          value={googleKey}
          onInput={(e) => setGoogleKey(e.target.value)}
        />
      </List>
      <SectionHeader>Meta de leitura</SectionHeader>
      <List strongIos inset outlineIos>
        <ListInput
          label="Livros por ano"
          type="number"
          value={yearlyGoal}
          onInput={(e) => setYearlyGoal(e.target.value)}
        />
      </List>
      <SectionHeader>Planilha</SectionHeader>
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
      <SectionHeader>CSV (colunas da planilha)</SectionHeader>
      <Block className="flex flex-col gap-2 px-4">
        <Button large rounded outline onClick={exportCsv}>
          Exportar CSV
        </Button>
        <input
          ref={fileRef}
          type="file"
          accept=".csv,text/csv"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0]
            if (!file) return
            void file.text().then(importCsv)
            e.target.value = ''
          }}
        />
        <Button large rounded outline onClick={() => fileRef.current?.click()}>
          Importar CSV
        </Button>
        {showDemoClear ? (
          <Button large rounded tonal onClick={clearDemo}>
            Limpar dados de demonstração
          </Button>
        ) : null}
      </Block>
      <Toast opened={Boolean(toast)}>{toast}</Toast>
    </Page>
  )
}