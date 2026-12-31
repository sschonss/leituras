import { useRef } from 'react'
import { BookCover } from './BookCover'
import type { Book } from '../types/book'

interface BookCoverGridProps {
  books: Book[]
  columns?: 2 | 3
  showRating?: boolean
  onSelect: (id: string) => void
  onLongPress?: (book: Book) => void
}

export function BookCoverGrid({
  books,
  columns = 3,
  showRating,
  onSelect,
  onLongPress,
}: BookCoverGridProps) {
  const cols = columns === 2 ? 'grid-cols-2' : 'grid-cols-3'
  return (
    <div className={`grid ${cols} gap-3 px-4 pb-28`}>
      {books.map((book) => (
        <GridCover
          key={book.id}
          onSelect={() => onSelect(book.id)}
          onLongPress={onLongPress ? () => onLongPress(book) : undefined}
        >
          <BookCover
            src={book.capa}
            titulo={book.titulo}
            className="w-full aspect-[2/3] cover-shadow group-hover:brightness-105"
          />
          <p className="text-[13px] font-semibold mt-2 line-clamp-2 leading-snug">
            {book.titulo}
          </p>
          <p className="text-[11px] opacity-55 line-clamp-1">{book.autores}</p>
          {showRating && book.nota ? (
            <p className="text-xs text-amber-500 font-semibold mt-1">
              {book.nota}★
            </p>
          ) : null}
        </GridCover>
      ))}
    </div>
  )
}

function GridCover({
  children,
  onSelect,
  onLongPress,
}: {
  children: React.ReactNode
  onSelect: () => void
  onLongPress?: () => void
}) {
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const moved = useRef(false)

  const clear = () => {
    if (timer.current) {
      clearTimeout(timer.current)
      timer.current = null
    }
  }

  return (
    <button
      type="button"
      className="text-left group active:scale-[0.97] transition-transform select-none"
      onClick={() => {
        if (!moved.current) onSelect()
        moved.current = false
      }}
      onPointerDown={() => {
        moved.current = false
        if (!onLongPress) return
        timer.current = setTimeout(() => {
          if (navigator.vibrate) navigator.vibrate(12)
          onLongPress()
        }, 520)
      }}
      onPointerMove={() => {
        moved.current = true
        clear()
      }}
      onPointerUp={clear}
      onPointerCancel={clear}
    >
      {children}
    </button>
  )
}