import { Block, Button } from 'konsta/react'
import { usePwaUpdate } from '../pwa/PwaUpdateProvider'

export function PwaUpdateBanner() {
  const { needRefresh, applyUpdate, swEnabled } = usePwaUpdate()
  if (!swEnabled || !needRefresh) return null

  return (
    <div
      className="fixed left-0 right-0 z-50 px-3 pointer-events-none"
      style={{
        bottom: 'calc(4.25rem + env(safe-area-inset-bottom, 0px))',
      }}
    >
      <Block
        strong
        className="pointer-events-auto mx-auto max-w-md !p-3 flex items-center gap-3 rounded-2xl shadow-lg border border-black/10 dark:border-white/10 bg-ios-light-surface-1 dark:bg-ios-dark-surface-1"
      >
        <p className="text-sm flex-1 leading-snug">
          Nova versão disponível
        </p>
        <Button
          small
          rounded
          onClick={() => void applyUpdate()}
        >
          Atualizar
        </Button>
      </Block>
    </div>
  )
}