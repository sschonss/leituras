import { Block, Button } from 'konsta/react'
import { hasSyncConfigured, loadSyncSettings } from '../lib/settings'

interface DataSafetyBannerProps {
  onExport: () => void
  className?: string
}

export function DataSafetyBanner({
  onExport,
  className = '',
}: DataSafetyBannerProps) {
  if (hasSyncConfigured(loadSyncSettings())) return null
  return (
    <Block
      strong
      className={`mx-4 mb-3 !p-3 rounded-2xl border border-amber-500/25 bg-amber-500/8 dark:bg-amber-400/10 ${className}`}
    >
      <p className="text-sm leading-snug opacity-90">
        Seus dados estão só neste aparelho. Configure a sincronização em
        Ajustes ou exporte um backup.
      </p>
      <Button small rounded className="mt-2" onClick={onExport}>
        Exportar CSV
      </Button>
    </Block>
  )
}