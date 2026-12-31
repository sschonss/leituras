import { useState } from 'react'

interface BookCoverProps {
  src: string
  titulo: string
  className?: string
}

export function BookCover({ src, titulo, className = '' }: BookCoverProps) {
  const [failed, setFailed] = useState(false)
  const showImg = src && !failed

  if (showImg) {
    return (
      <img
        src={src}
        alt={titulo}
        className={`object-cover rounded-md bg-ios-light-surface-2 dark:bg-ios-dark-surface-2 ${className}`}
        loading="lazy"
        onError={() => setFailed(true)}
      />
    )
  }
  const hue = (titulo.charCodeAt(0) * 17) % 360
  return (
    <div
      className={`flex items-end justify-start rounded-md text-white font-bold text-xs p-2 cover-shadow ${className}`}
      style={{
        background: `linear-gradient(145deg, hsl(${hue} 62% 42%), hsl(${hue + 40} 55% 28%))`,
      }}
    >
      <span className="drop-shadow-sm leading-tight line-clamp-3">{titulo}</span>
    </div>
  )
}