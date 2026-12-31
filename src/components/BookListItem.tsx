import { ListItem, Icon } from 'konsta/react'
import { BookCover } from './BookCover'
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
      ? `${pct}% · pág. ${book.pagina_atual}${book.paginas ? `/${book.paginas}` : ''}`
      : book.autores)

  return (
    <ListItem
      onClick={onClick}
      title={book.titulo}
      subtitle={sub}
      media={
        <BookCover src={book.capa} titulo={book.titulo} className="w-12 h-16" />
      }
      after={
        book.status === 'lidos' && book.nota ? (
          <span className="text-amber-500 text-sm font-medium">{book.nota}★</span>
        ) : (
          <Icon
            ios="chevron_right"
            material="chevron_right"
            className="opacity-40"
          />
        )
      }
    />
  )
}