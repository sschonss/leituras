import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Page,
  Navbar,
  Block,
  Segmented,
  SegmentedButton,
  Fab,
  List,
} from 'konsta/react'
import {
  DragDropContext,
  Draggable,
  Droppable,
  type DropResult,
} from '@hello-pangea/dnd'
import { useBooksContext } from '../context/BooksContext'
import { BookListItem } from '../components/BookListItem'
import { AppIcon } from '../components/AppIcon'
import { STATUS_LABELS, type BookStatus } from '../types/book'
import { nowIso } from '../lib/bookFactory'
import { persistReorderWithSync } from '../sync/engine'

const SEGMENTS: BookStatus[] = ['lendo', 'proximas', 'quero_ler', 'lidos']

export function HomePage() {
  const navigate = useNavigate()
  const { booksByStatus, refresh, loading } = useBooksContext()
  const [segment, setSegment] = useState<BookStatus>('lendo')
  const list = booksByStatus(segment)

  const onDragEnd = async (result: DropResult) => {
    if (!result.destination || segment !== 'proximas') return
    const items = [...list]
    const [removed] = items.splice(result.source.index, 1)
    items.splice(result.destination.index, 0, removed)
    const reordered = items.map((b, i) => ({
      ...b,
      ordem: i + 1,
      atualizado_em: nowIso(),
    }))
    await persistReorderWithSync(reordered)
    await refresh()
  }

  return (
    <Page>
      <Navbar large title="Leituras" subtitle="Sua biblioteca" />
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
        <Block className="text-center opacity-60">Carregando…</Block>
      ) : list.length === 0 ? (
        <Block className="text-center opacity-60 mt-8 px-6">
          Nenhum livro em {STATUS_LABELS[segment].toLowerCase()}.
        </Block>
      ) : segment === 'proximas' ? (
        <DragDropContext onDragEnd={onDragEnd}>
          <Droppable droppableId="proximas">
            {(provided) => (
              <div ref={provided.innerRef} {...provided.droppableProps}>
                <List strongIos inset outlineIos>
                  {list.map((book, index) => (
                    <Draggable key={book.id} draggableId={book.id} index={index}>
                      {(drag) => (
                        <div
                          ref={drag.innerRef}
                          {...drag.draggableProps}
                          {...drag.dragHandleProps}
                        >
                          <BookListItem
                            book={book}
                            onClick={() => navigate(`/livro/${book.id}`)}
                          />
                        </div>
                      )}
                    </Draggable>
                  ))}
                </List>
                {provided.placeholder}
              </div>
            )}
          </Droppable>
        </DragDropContext>
      ) : (
        <List strongIos inset outlineIos>
          {list.map((book) => (
            <BookListItem
              key={book.id}
              book={book}
              onClick={() => navigate(`/livro/${book.id}`)}
            />
          ))}
        </List>
      )}
      <Fab
        className="!fixed right-4 z-40"
        style={{
          bottom: 'calc(5.75rem + env(safe-area-inset-bottom, 0px))',
        }}
        aria-label="Adicionar"
        icon={<AppIcon name="plus" size={26} className="text-white" strokeWidth={2.5} />}
        onClick={() => navigate('/adicionar')}
      />
    </Page>
  )
}