import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  type ReactNode,
} from 'react'
import { useRegisterSW } from 'virtual:pwa-register/react'

type CheckResult = 'ready' | 'latest' | 'unsupported'

type PwaUpdateContextValue = {
  needRefresh: boolean
  applyUpdate: () => Promise<void>
  checkForUpdates: () => Promise<CheckResult>
  swEnabled: boolean
}

const PwaUpdateContext = createContext<PwaUpdateContextValue | null>(null)

const UPDATE_INTERVAL_MS = 30 * 60 * 1000

function swDisabled(): boolean {
  return import.meta.env.VITE_ENABLE_SW === 'false'
}

async function waitForWaitingWorker(
  reg: ServiceWorkerRegistration,
  timeoutMs: number,
): Promise<boolean> {
  if (reg.waiting) return true
  const installing = reg.installing
  if (!installing) return false
  return new Promise((resolve) => {
    const timer = window.setTimeout(() => {
      installing.removeEventListener('statechange', onChange)
      resolve(Boolean(reg.waiting))
    }, timeoutMs)
    const onChange = () => {
      if (installing.state === 'installed' && reg.waiting) {
        window.clearTimeout(timer)
        installing.removeEventListener('statechange', onChange)
        resolve(true)
      }
    }
    installing.addEventListener('statechange', onChange)
  })
}

export function PwaUpdateProvider({ children }: { children: ReactNode }) {
  const registrationRef = useRef<ServiceWorkerRegistration | null>(null)
  const enabled = !swDisabled()

  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    immediate: enabled,
    onRegisteredSW(_url, registration) {
      registrationRef.current = registration ?? null
      if (!registration) return
      if (registration.waiting) setNeedRefresh(true)
      registration.addEventListener('updatefound', () => {
        const installing = registration.installing
        if (!installing) return
        installing.addEventListener('statechange', () => {
          if (
            installing.state === 'installed' &&
            navigator.serviceWorker.controller &&
            registration.waiting
          ) {
            setNeedRefresh(true)
          }
        })
      })
      void registration.update()
    },
  })

  const bumpCheck = useCallback(() => {
    if (!enabled) return
    void registrationRef.current?.update()
  }, [enabled])

  useEffect(() => {
    if (!enabled) return
    void navigator.serviceWorker.getRegistration().then((reg) => {
      if (reg?.waiting) setNeedRefresh(true)
    })
  }, [enabled, setNeedRefresh])

  useEffect(() => {
    if (!enabled) return
    bumpCheck()
    const onVisibility = () => {
      if (document.visibilityState === 'visible') bumpCheck()
    }
    document.addEventListener('visibilitychange', onVisibility)
    const intervalId = window.setInterval(bumpCheck, UPDATE_INTERVAL_MS)
    return () => {
      document.removeEventListener('visibilitychange', onVisibility)
      window.clearInterval(intervalId)
    }
  }, [enabled, bumpCheck])

  const applyUpdate = useCallback(async () => {
    await updateServiceWorker(true)
  }, [updateServiceWorker])

  const checkForUpdates = useCallback(async (): Promise<CheckResult> => {
    if (!enabled || !('serviceWorker' in navigator)) return 'unsupported'
    let reg = registrationRef.current
    if (!reg) {
      reg = (await navigator.serviceWorker.getRegistration()) ?? null
      registrationRef.current = reg
    }
    if (!reg) return 'unsupported'
    await reg.update()
    if (needRefresh || reg.waiting) return 'ready'
    const waiting = await waitForWaitingWorker(reg, 8000)
    if (waiting) setNeedRefresh(true)
    return waiting ? 'ready' : 'latest'
  }, [enabled, needRefresh, setNeedRefresh])

  const value: PwaUpdateContextValue = {
    needRefresh,
    applyUpdate,
    checkForUpdates,
    swEnabled: enabled,
  }

  return (
    <PwaUpdateContext.Provider value={value}>
      {children}
    </PwaUpdateContext.Provider>
  )
}

export function usePwaUpdate(): PwaUpdateContextValue {
  const ctx = useContext(PwaUpdateContext)
  if (!ctx) throw new Error('PwaUpdateProvider')
  return ctx
}