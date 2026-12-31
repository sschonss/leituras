import { ListItem, Progressbar } from 'konsta/react'
import { BookCover } from './BookCover'
import { AppIcon } from './AppIcon'
import type { Book } from '../types/book'
import { progressPercent } from '../lib/bookFactory'

interface BookListItemProps {
  book: Book
  subtitle?: string
  onClick: () => void
}

export function BookListItem({ book, subtitle, onClick }: BookListItemProps) {
  const pct = progressPercent(book)
  const sub =
    subtitle ??
    (book.status === 'lendo'
      ? `pág. ${book.pagina_atual}${book.paginas ? ` de ${book.paginas}` : ''} · ${pct}%`
      : book.autores)

  return (
    <ListItem
      onClick={onClick}
      title={book.titulo}
      subtitle={sub}
      text={
        book.status === 'lendo' && book.paginas > 0 ? (
          <div className="mt-2 pr-2">
            <Progressbar progress={pct / 100} />
          </div>
        ) : undefined
      }
      media={
        <BookCover
          src={book.capa}
          titulo={book.titulo}
          className="w-14 h-[4.25rem] cover-shadow"
        />
      }
      after={
        book.status === 'lidos' && book.nota ? (
          <span className="text-amber-500 text-sm font-semibold tabular-nums">
            {book.nota}★
          </span>
        ) : (
          <AppIcon name="chevron_right" size={18} className="opacity-35" />
        )
      }
    />
  )
}