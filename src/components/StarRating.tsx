import { useMemo } from 'react'

interface StarRatingProps {
  value: number
  onChange?: (value: number) => void
  size?: number
}

export function StarRating({ value, onChange, size = 28 }: StarRatingProps) {
  const stars = useMemo(() => [1, 2, 3, 4, 5], [])
  return (
    <div className="flex gap-0.5" role="group" aria-label="Nota">
      {stars.map((star) => {
        const filled = value >= star
        const half = !filled && value >= star - 0.5
        return (
          <button
            key={star}
            type="button"
            className="relative p-0 border-0 bg-transparent leading-none"
            style={{ fontSize: size }}
            disabled={!onChange}
            onClick={(e) => {
              if (!onChange) return
              const rect = e.currentTarget.getBoundingClientRect()
              const halfClick = e.clientX - rect.left < rect.width / 2
              onChange(halfClick ? star - 0.5 : star)
            }}
          >
            <span className="text-black/15 dark:text-white/20">★</span>
            <span
              className="absolute inset-0 overflow-hidden text-amber-500"
              style={{ width: filled ? '100%' : half ? '50%' : '0%' }}
            >
              ★
            </span>
          </button>
        )
      })}
    </div>
  )
}