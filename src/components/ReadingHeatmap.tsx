interface ReadingHeatmapProps {
  counts: Map<string, number>
  weeks?: number
}

function shiftDay(day: string, delta: number): string {
  const [y, m, d] = day.split('-').map(Number)
  const dt = new Date(Date.UTC(y, m - 1, d))
  dt.setUTCDate(dt.getUTCDate() + delta)
  return dt.toISOString().slice(0, 10)
}

export function ReadingHeatmap({ counts, weeks = 20 }: ReadingHeatmapProps) {
  const today = new Date()
  const offset = today.getTimezoneOffset()
  const local = new Date(today.getTime() - offset * 60_000)
  let end = local.toISOString().slice(0, 10)
  const cells: { day: string; count: number }[] = []
  for (let i = weeks * 7 - 1; i >= 0; i -= 1) {
    const day = shiftDay(end, -i)
    cells.push({ day, count: counts.get(day) ?? 0 })
  }
  const max = Math.max(1, ...cells.map((c) => c.count))

  return (
    <div className="reading-heatmap px-4 overflow-x-auto pb-2">
      <div
        className="inline-grid gap-1"
        style={{ gridTemplateColumns: `repeat(${weeks}, minmax(0, 1fr))` }}
      >
        {cells.map((cell) => (
          <div
            key={cell.day}
            className="w-3 h-3 rounded-sm"
            style={{
              backgroundColor:
                cell.count === 0
                  ? 'rgba(128,128,128,0.15)'
                  : `rgba(99,102,241,${0.25 + (cell.count / max) * 0.75})`,
            }}
            title={`${cell.day}: ${cell.count}`}
          />
        ))}
      </div>
    </div>
  )
}