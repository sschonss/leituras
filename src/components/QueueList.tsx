import { List } from 'konsta/react'
import { GripVertical } from 'lucide-react'
import {
  DragDropContext,
  Draggable,
  Droppable,
  type DropResult,
} from '@hello-pangea/dnd'
import { BookListItem } from './BookListItem'
import type { Book } from '../types/book'

interface QueueListProps {
  books: Book[]
  onReorder: (books: Book[]) => void | Promise<void>
  onOpen: (id: string) => void
}

export function QueueList({ books, onReorder, onOpen }: QueueListProps) {
  const onDragEnd = (result: DropResult) => {
    if (!result.destination) return
    const items = [...books]
    const [removed] = items.splice(result.source.index, 1)
    items.splice(result.destination.index, 0, removed)
    void onReorder(items)
  }

  return (
    <DragDropContext onDragEnd={onDragEnd}>
      <Droppable droppableId="proximas-queue">
        {(provided) => (
          <div ref={provided.innerRef} {...provided.droppableProps}>
            <List strongIos inset outlineIos>
              {books.map((book, index) => (
                <Draggable key={book.id} draggableId={book.id} index={index}>
                  {(drag, snapshot) => (
                    <div
                      ref={drag.innerRef}
                      {...drag.draggableProps}
                      className={
                        snapshot.isDragging ? 'opacity-95 scale-[1.01]' : ''
                      }
                    >
                      <div className="flex items-stretch">
                        <button
                          type="button"
                          className="pl-3 pr-1 flex items-center text-black/35 dark:text-white/35 touch-none"
                          aria-label="Reordenar"
                          {...drag.dragHandleProps}
                        >
                          <GripVertical size={20} />
                        </button>
                        <div className="flex-1 min-w-0">
                          <BookListItem
                            book={book}
                            onClick={() => onOpen(book.id)}
                          />
                        </div>
                      </div>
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
  )
}