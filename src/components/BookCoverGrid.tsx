import { BookCover } from './BookCover'
import type { Book } from '../types/book'

interface BookCoverGridProps {
  books: Book[]
  columns?: 2 | 3
  showRating?: boolean
  onSelect: (id: string) => void
}

export function BookCoverGrid({
  books,
  columns = 3,
  showRating,
  onSelect,
}: BookCoverGridProps) {
  const cols = columns === 2 ? 'grid-cols-2' : 'grid-cols-3'
  return (
    <div className={`grid ${cols} gap-3 px-4 pb-4`}>
      {books.map((book) => (
        <button
          key={book.id}
          type="button"
          className="text-left group active:scale-[0.97] transition-transform"
          onClick={() => onSelect(book.id)}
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
        </button>
      ))}
    </div>
  )
}