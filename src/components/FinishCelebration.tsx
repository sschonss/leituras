import { useEffect } from 'react'

interface FinishCelebrationProps {
  show: boolean
  title: string
  onDone: () => void
}

export function FinishCelebration({ show, title, onDone }: FinishCelebrationProps) {
  useEffect(() => {
    if (!show) return
    if ('vibrate' in navigator) navigator.vibrate([12, 40, 12])
    const t = window.setTimeout(onDone, 2200)
    return () => window.clearTimeout(t)
  }, [show, onDone])

  if (!show) return null

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center pointer-events-none px-6"
      aria-live="polite"
    >
      <div className="rounded-3xl px-8 py-6 bg-indigo-600 text-white text-center shadow-2xl animate-celebrate">
        <p className="text-3xl mb-2">🎉</p>
        <p className="font-bold text-lg">Parabéns!</p>
        <p className="text-sm opacity-90 mt-1 line-clamp-2">{title}</p>
      </div>
    </div>
  )
}