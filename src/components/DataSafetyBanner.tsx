import { HardDrive } from 'lucide-react'
import { hasSyncConfigured, loadSyncSettings } from '../lib/settings'
import {
  dismissDataSafetyBanner,
  shouldShowDataSafetyBanner,
} from '../lib/dataSafetyDismiss'
import type { Book } from '../types/book'
import { useState } from 'react'

interface DataSafetyBannerProps {
  books: Book[]
  onExport: () => void
  className?: string
}

export function DataSafetyBanner({
  books,
  onExport,
  className = '',
}: DataSafetyBannerProps) {
  const [hidden, setHidden] = useState(false)

  if (hasSyncConfigured(loadSyncSettings())) return null
  if (hidden || !shouldShowDataSafetyBanner(books)) return null

  return (
    <div
      className={`mx-4 mb-2 flex items-center gap-2 rounded-xl border border-black/8 dark:border-white/10 bg-ios-light-surface-1 dark:bg-ios-dark-surface-1 px-2.5 py-2 ${className}`}
      role="status"
    >
      <HardDrive
        size={18}
        strokeWidth={2}
        className="shrink-0 opacity-45"
        aria-hidden
      />
      <p className="flex-1 min-w-0 text-[12px] leading-snug opacity-80">
        Dados só neste aparelho — exporte um backup.
      </p>
      <button
        type="button"
        className="shrink-0 text-[13px] font-semibold text-indigo-600 dark:text-indigo-400 px-1"
        onClick={onExport}
      >
        Exportar
      </button>
      <button
        type="button"
        className="shrink-0 text-[12px] opacity-45 px-1"
        aria-label="Dispensar"
        onClick={() => {
          dismissDataSafetyBanner(books)
          setHidden(true)
        }}
      >
        ✕
      </button>
    </div>
  )
}