import { useRef, useState } from 'react'
import { BookListItem } from './BookListItem'
import type { Book } from '../types/book'

interface SwipeBookRowProps {
  book: Book
  onOpen: () => void
  onArchive: () => void
  onRemove: () => void
}

export function SwipeBookRow({
  book,
  onOpen,
  onArchive,
  onRemove,
}: SwipeBookRowProps) {
  const startX = useRef(0)
  const [offset, setOffset] = useState(0)

  return (
    <div className="relative overflow-hidden">
      <div className="absolute inset-y-0 right-0 flex">
        <button
          type="button"
          className="w-20 bg-amber-500 text-white text-xs font-semibold"
          onClick={onArchive}
        >
          Lista
        </button>
        <button
          type="button"
          className="w-20 bg-red-500 text-white text-xs font-semibold"
          onClick={onRemove}
        >
          Excluir
        </button>
      </div>
      <div
        className="bg-ios-light-surface-1 dark:bg-ios-dark-surface-1 transition-transform duration-150"
        style={{ transform: `translateX(${offset}px)` }}
        onTouchStart={(e) => {
          startX.current = e.touches[0].clientX
        }}
        onTouchMove={(e) => {
          const delta = e.touches[0].clientX - startX.current
          setOffset(Math.max(-160, Math.min(0, delta)))
        }}
        onTouchEnd={() => {
          setOffset(offset < -60 ? -160 : 0)
        }}
      >
        <BookListItem book={book} onClick={onOpen} />
      </div>
    </div>
  )
}