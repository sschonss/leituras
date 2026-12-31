import type { ProgressEntry } from '../types/book'

interface ProgressHistoryChartProps {
  entries: ProgressEntry[]
}

export function ProgressHistoryChart({ entries }: ProgressHistoryChartProps) {
  const sorted = [...entries].sort((a, b) => a.data.localeCompare(b.data))
  const last = sorted.slice(-14)
  if (last.length < 2) {
    return (
      <p className="text-sm opacity-50 px-4">
        Registre páginas para ver o histórico.
      </p>
    )
  }
  const max = Math.max(...last.map((e) => e.pagina), 1)
  return (
    <div className="px-4 flex items-end gap-1 h-24">
      {last.map((e) => {
        const h = Math.max(8, Math.round((e.pagina / max) * 100))
        return (
          <div
            key={e.id}
            className="flex-1 flex flex-col items-center gap-1 min-w-0"
            title={`${e.data.slice(0, 10)} · pág. ${e.pagina}`}
          >
            <div
              className="w-full max-w-[14px] rounded-t-md bg-indigo-500/80"
              style={{ height: `${h}%` }}
            />
            <span className="text-[9px] opacity-40 truncate w-full text-center">
              {e.data.slice(5, 10)}
            </span>
          </div>
        )
      })}
    </div>
  )
}