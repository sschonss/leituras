import { useRef, useState } from 'react'
import { BookListItem } from './BookListItem'
import type { Book } from '../types/book'

interface SwipeBookRowProps {
  book: Book
  onOpen: () => void
  onMarkRead: () => void
  onMoveProximas: () => void
}

export function SwipeBookRow({
  book,
  onOpen,
  onMarkRead,
  onMoveProximas,
}: SwipeBookRowProps) {
  const startX = useRef(0)
  const offsetRef = useRef(0)
  const [offset, setOffset] = useState(0)

  const applyOffset = (value: number) => {
    offsetRef.current = value
    setOffset(value)
  }

  return (
    <div className="swipe-book-row relative overflow-hidden">
      <div className="absolute inset-y-0 right-0 flex">
        <button
          type="button"
          className="w-24 bg-indigo-500 text-white text-xs font-semibold px-1"
          onClick={onMoveProximas}
        >
          Próximas
        </button>
        <button
          type="button"
          className="w-20 bg-emerald-600 text-white text-xs font-semibold"
          onClick={onMarkRead}
        >
          Lido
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
          applyOffset(Math.max(-160, Math.min(0, delta)))
        }}
        onTouchEnd={() => {
          applyOffset(offsetRef.current < -60 ? -160 : 0)
        }}
        onPointerDown={(e) => {
          if (e.pointerType === 'touch') return
          startX.current = e.clientX
          ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
        }}
        onPointerMove={(e) => {
          if (e.pointerType === 'touch') return
          const delta = e.clientX - startX.current
          applyOffset(Math.max(-160, Math.min(0, delta)))
        }}
        onPointerUp={(e) => {
          if (e.pointerType === 'touch') return
          applyOffset(offsetRef.current < -60 ? -160 : 0)
          ;(e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId)
        }}
      >
        <BookListItem book={book} onClick={onOpen} />
      </div>
    </div>
  )
}