const GBOOKS_KEY = 'leituras_gbooks_key'
const YEARLY_GOAL = 'leituras_yearly_goal'
const SKIP_DEMO = 'leituras_skip_demo'

export interface AppSettings {
  googleBooksApiKey: string
  yearlyGoal: number
  skipDemoSeed: boolean
}

export function loadAppSettings(): AppSettings {
  const goal = Number(localStorage.getItem(YEARLY_GOAL))
  return {
    googleBooksApiKey: localStorage.getItem(GBOOKS_KEY) ?? '',
    yearlyGoal: goal > 0 ? goal : 12,
    skipDemoSeed: localStorage.getItem(SKIP_DEMO) === '1',
  }
}

export function saveAppSettings(patch: Partial<AppSettings>): void {
  const current = loadAppSettings()
  const next = { ...current, ...patch }
  localStorage.setItem(GBOOKS_KEY, next.googleBooksApiKey.trim())
  localStorage.setItem(YEARLY_GOAL, String(next.yearlyGoal))
  localStorage.setItem(SKIP_DEMO, next.skipDemoSeed ? '1' : '0')
}