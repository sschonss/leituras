import { useBooksContext } from '../context/BooksContext'

export function SyncStatusPill() {
  const { syncMeta } = useBooksContext()
  const { syncing, lastSyncAt, lastSyncFailed } = syncMeta
  let label = 'Offline'
  if (syncing) label = 'Sincronizando…'
  else if (lastSyncFailed) label = 'Sync com erro'
  else if (lastSyncAt) label = 'Em dia'
  return (
    <span
      className={`text-[11px] font-medium px-2.5 py-1 rounded-full ${
        syncing
          ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
          : lastSyncFailed
            ? 'bg-red-500/15 text-red-600 dark:text-red-400'
            : lastSyncAt
              ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
              : 'bg-black/5 dark:bg-white/10 text-black/50 dark:text-white/50'
      }`}
    >
      {label}
    </span>
  )
}