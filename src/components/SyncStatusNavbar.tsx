import { useEffect, useState } from 'react'
import { Cloud, CloudOff, Loader2 } from 'lucide-react'
import { useBooksContext } from '../context/BooksContext'
import { hasSyncConfigured, loadSyncSettings } from '../lib/settings'
import { hasOnlyDemoBooks } from '../lib/demo'

export function SyncStatusNavbar() {
  const { syncMeta } = useBooksContext()
  const { syncing, lastSyncAt, lastSyncFailed } = syncMeta
  const [online, setOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  )
  const [demoOnly, setDemoOnly] = useState(false)

  useEffect(() => {
    void hasOnlyDemoBooks().then(setDemoOnly)
    const on = () => setOnline(true)
    const off = () => setOnline(false)
    window.addEventListener('online', on)
    window.addEventListener('offline', off)
    return () => {
      window.removeEventListener('online', on)
      window.removeEventListener('offline', off)
    }
  }, [])

  const configured = hasSyncConfigured(loadSyncSettings())

  if (!online) {
    return (
      <span className="flex items-center gap-1 text-[11px] font-medium opacity-55 pr-1">
        <CloudOff size={14} strokeWidth={2.25} />
        Offline
      </span>
    )
  }

  if (syncing) {
    return (
      <span className="flex items-center gap-1 text-[11px] font-medium opacity-55 pr-1">
        <Loader2 size={14} className="animate-spin" />
        Sync
      </span>
    )
  }

  if (lastSyncFailed && configured) {
    return (
      <span className="flex items-center gap-1 text-[11px] font-medium text-red-500/80 pr-1">
        <CloudOff size={14} />
        Erro
      </span>
    )
  }

  if (configured && lastSyncAt) {
    return (
      <span className="flex items-center gap-1 text-[11px] font-medium opacity-40 pr-1">
        <Cloud size={14} />
      </span>
    )
  }

  if (demoOnly && !configured) {
    return (
      <span className="text-[11px] font-medium opacity-40 pr-1">Demonstração</span>
    )
  }

  return null
}