import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Page,
  Navbar,
  Segmented,
  SegmentedButton,
  Fab,
  List,
  ListInput,
  Dialog,
  DialogButton,
} from 'konsta/react'
import { useBooksContext } from '../context/BooksContext'
import { BookListItem } from '../components/BookListItem'
import { AppIcon } from '../components/AppIcon'
import { ReadingHero } from '../components/ReadingHero'
import { BookCoverGrid } from '../components/BookCoverGrid'
import { QueueList } from '../components/QueueList'
import { LibraryEmpty } from '../components/LibraryEmpty'
import { PullToRefresh } from '../components/PullToRefresh'
import { SyncStatusNavbar } from '../components/SyncStatusNavbar'
import { SwipeBookRow } from '../components/SwipeBookRow'
import { STATUS_LABELS, type Book, type BookStatus } from '../types/book'
import { applyStatusDates, nowIso } from '../lib/bookFactory'
import { DataSafetyBanner } from '../components/DataSafetyBanner'
import { downloadBooksCsv } from '../lib/downloadCsv'
import {
  persistBookWithSync,
  persistDeleteWithSync,
  persistProgressWithSync,
  persistReorderWithSync,
} from '../sync/engine'
import { v4 as uuidv4 } from 'uuid'

const SEGMENTS: BookStatus[] = ['lendo', 'proximas', 'quero_ler', 'lidos']

export function HomePage() {
  const navigate = useNavigate()
  const { booksByStatus, books, refresh, loading, syncNow } = useBooksContext()
  const [segment, setSegment] = useState<BookStatus>('lendo')
  const [menuBook, setMenuBook] = useState<Book | null>(null)
  const [filter, setFilter] = useState('')
  const list = booksByStatus(segment)
  const filtered = useMemo(() => {
    const q = filter.trim().toLowerCase()
    if (!q) return list
    return list.filter(
      (b) =>
        b.titulo.toLowerCase().includes(q) ||
        b.autores.toLowerCase().includes(q),
    )
  }, [list, filter])

  const heroBook = segment === 'lendo' ? filtered[0] : null
  const restLendo = segment === 'lendo' ? filtered.slice(1) : filtered

  const reorderQueue = async (items: Book[]) => {
    const reordered = items.map((b, i) => ({
      ...b,
      ordem: i + 1,
      atualizado_em: nowIso(),
    }))
    await persistReorderWithSync(reordered)
    await refresh()
  }

  const addPages = async (book: Book, delta: number) => {
    const pagina = Math.max(0, book.pagina_atual + delta)
    const next = { ...book, pagina_atual: pagina, atualizado_em: nowIso() }
    await persistBookWithSync(next)
    await persistProgressWithSync({
      id: uuidv4(),
      livro_id: book.id,
      pagina,
      data: new Date().toISOString(),
    })
    await refresh()
  }

  const moveToProximas = async (book: Book) => {
    const next = applyStatusDates(book, 'proximas', book.status)
    await persistBookWithSync({
      ...next,
      ordem: Date.now(),
      atualizado_em: nowIso(),
    })
    await refresh()
  }

  const markAsRead = async (book: Book) => {
    let next = applyStatusDates(book, 'lidos', book.status)
    next = {
      ...next,
      pagina_atual: book.paginas || book.pagina_atual,
      atualizado_em: nowIso(),
    }
    await persistBookWithSync(next)
    await refresh()
  }

  return (
    <Page>
      <Navbar
        large
        title="Leituras"
        subtitle="Sua biblioteca"
        right={<SyncStatusNavbar />}
      />
      <PullToRefresh onRefresh={syncNow}>
        <div className="px-4 pb-2">
          <List inset strongIos>
            <ListInput
              type="search"
              placeholder="Buscar por título ou autor"
              value={filter}
              onInput={(e) => setFilter(e.target.value)}
            />
          </List>
        </div>
        <DataSafetyBanner books={books} onExport={() => downloadBooksCsv(books)} />
        <div className="segment-wrap">
          <Segmented strong rounded>
            {SEGMENTS.map((s) => (
              <SegmentedButton
                key={s}
                active={segment === s}
                onClick={() => setSegment(s)}
              >
                {STATUS_LABELS[s].replace('Próximas leituras', 'Próximas')}
              </SegmentedButton>
            ))}
          </Segmented>
        </div>
        {loading ? (
          <p className="text-center opacity-60 py-8">Carregando…</p>
        ) : filtered.length === 0 ? (
          <LibraryEmpty
            status={segment}
            onAction={() => navigate('/adicionar')}
          />
        ) : segment === 'lendo' ? (
          <>
            {heroBook ? (
              <ReadingHero
                book={heroBook}
                onOpen={() => navigate(`/livro/${heroBook.id}`)}
                onAddPages={(d) => void addPages(heroBook, d)}
              />
            ) : null}
            {restLendo.length > 0 ? (
              <List strongIos inset outlineIos>
                {restLendo.map((book) => (
                  <SwipeBookRow
                    key={book.id}
                    book={book}
                    onOpen={() => navigate(`/livro/${book.id}`)}
                    onMarkRead={() => void markAsRead(book)}
                    onMoveProximas={() => void moveToProximas(book)}
                  />
                ))}
              </List>
            ) : null}
          </>
        ) : segment === 'proximas' ? (
          <QueueList
            books={filtered}
            onReorder={reorderQueue}
            onOpen={(id) => navigate(`/livro/${id}`)}
          />
        ) : segment === 'quero_ler' || segment === 'lidos' ? (
          <BookCoverGrid
            books={filtered}
            columns={segment === 'lidos' ? 3 : 2}
            showRating={segment === 'lidos'}
            onSelect={(id) => navigate(`/livro/${id}`)}
            onLongPress={(b) => setMenuBook(b)}
          />
        ) : (
          <List strongIos inset outlineIos>
            {filtered.map((book) => (
              <BookListItem
                key={book.id}
                book={book}
                onClick={() => navigate(`/livro/${book.id}`)}
              />
            ))}
          </List>
        )}
      </PullToRefresh>
      {menuBook ? (
        <Dialog
          opened
          title={menuBook.titulo}
          content={menuBook.autores}
          buttons={
            <>
              <DialogButton onClick={() => setMenuBook(null)}>Fechar</DialogButton>
              <DialogButton
                onClick={() => {
                  const id = menuBook.id
                  setMenuBook(null)
                  navigate(`/livro/${id}`)
                }}
              >
                Abrir
              </DialogButton>
              <DialogButton
                onClick={() => {
                  const b = menuBook
                  setMenuBook(null)
                  void moveToProximas(b)
                }}
              >
                Próximas
              </DialogButton>
              <DialogButton
                strong
                onClick={() => {
                  const b = menuBook
                  setMenuBook(null)
                  void persistDeleteWithSync(b.id).then(refresh)
                }}
              >
                Excluir
              </DialogButton>
            </>
          }
          onBackdropClick={() => setMenuBook(null)}
        />
      ) : null}
      <Fab
        className="!fixed right-4 z-40"
        style={{
          bottom: 'calc(5.75rem + env(safe-area-inset-bottom, 0px))',
        }}
        aria-label="Adicionar"
        icon={
          <AppIcon name="plus" size={26} className="text-white" strokeWidth={2.5} />
        }
        onClick={() => navigate('/adicionar')}
      />
    </Page>
  )
}