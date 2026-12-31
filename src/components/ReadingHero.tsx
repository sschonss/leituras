import { Button } from 'konsta/react'
import { BookCover } from './BookCover'
import { ProgressRing } from './ProgressRing'
import type { Book } from '../types/book'
import { progressPercent } from '../lib/bookFactory'

interface ReadingHeroProps {
  book: Book
  onOpen: () => void
  onAddPages: (delta: number) => void
}

export function ReadingHero({ book, onOpen, onAddPages }: ReadingHeroProps) {
  const pct = progressPercent(book)
  return (
    <button
      type="button"
      onClick={onOpen}
      className="reading-hero mx-4 mb-4 w-[calc(100%-2rem)] text-left rounded-3xl border border-black/5 dark:border-white/10 bg-ios-light-surface-1 dark:bg-ios-dark-surface-1 shadow-md overflow-hidden active:scale-[0.99] transition-transform duration-150"
    >
      <div className="p-4 flex gap-4 items-stretch">
        <BookCover
          src={book.capa}
          titulo={book.titulo}
          className="reading-hero-cover w-[5.5rem] h-[8.25rem] cover-shadow shrink-0"
        />
        <div className="flex-1 min-w-0 flex flex-col justify-between py-0.5">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-indigo-500">
              Lendo agora
            </p>
            <h3 className="text-xl font-bold leading-tight mt-1 line-clamp-2">
              {book.titulo}
            </h3>
            <p className="text-sm opacity-60 mt-1 line-clamp-1">{book.autores}</p>
          </div>
          <div className="flex items-center gap-3">
            <ProgressRing
              percent={pct}
              size={52}
              stroke={4}
              showLabel
              className="reading-hero-progress-ring shrink-0 text-indigo-600 dark:text-indigo-400"
            />
            <div className="min-w-0">
              <p className="text-sm opacity-60 leading-tight">
                Página {book.pagina_atual}
                {book.paginas ? ` de ${book.paginas}` : ''}
              </p>
            </div>
          </div>
        </div>
      </div>
      <div
        className="px-4 pb-4 flex gap-2"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => e.stopPropagation()}
      >
        <Button
          small
          rounded
          outline
          className="flex-1"
          onClick={() => onAddPages(1)}
        >
          +1 pág.
        </Button>
        <Button
          small
          rounded
          className="flex-1"
          onClick={() => onAddPages(10)}
        >
          +10 pág.
        </Button>
      </div>
    </button>
  )
}