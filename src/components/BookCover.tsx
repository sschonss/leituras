interface BookCoverProps {
  src: string
  titulo: string
  className?: string
}

export function BookCover({ src, titulo, className = '' }: BookCoverProps) {
  if (src) {
    return (
      <img
        src={src}
        alt={titulo}
        className={`object-cover rounded-lg bg-ios-light-surface-2 dark:bg-ios-dark-surface-2 shadow ${className}`}
        loading="lazy"
      />
    )
  }
  return (
    <div
      className={`flex items-center justify-center rounded-lg bg-gradient-to-br from-indigo-500 to-violet-600 text-white font-semibold text-center p-2 ${className}`}
    >
      {titulo.slice(0, 2).toUpperCase()}
    </div>
  )
}