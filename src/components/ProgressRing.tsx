interface ProgressRingProps {
  percent: number
  size?: number
  stroke?: number
  className?: string
  showLabel?: boolean
}

export function ProgressRing({
  percent,
  size = 56,
  stroke = 5,
  className = '',
  showLabel = false,
}: ProgressRingProps) {
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  const pct = Math.min(100, Math.max(0, percent))
  const offset = c - (pct / 100) * c
  return (
    <svg
      width={size}
      height={size}
      className={className}
      aria-hidden={!showLabel}
      role={showLabel ? 'img' : undefined}
      aria-label={showLabel ? `${pct}%` : undefined}
    >
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        className="stroke-indigo-500/20"
        strokeWidth={stroke}
      />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        className="stroke-indigo-500"
        strokeWidth={stroke}
        strokeLinecap="round"
        strokeDasharray={c}
        strokeDashoffset={offset}
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
      />
      {showLabel ? (
        <text
          x="50%"
          y="50%"
          dominantBaseline="middle"
          textAnchor="middle"
          className="fill-current text-[11px] font-bold tabular-nums"
        >
          {pct}%
        </text>
      ) : null}
    </svg>
  )
}