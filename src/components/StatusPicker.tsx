import { Actions, ActionsGroup, ActionsButton } from 'konsta/react'
import { BOOK_STATUSES, STATUS_LABELS, type BookStatus } from '../types/book'

interface StatusPickerProps {
  open: boolean
  onClose: () => void
  onPick: (status: BookStatus) => void
}

export function StatusPicker({ open, onClose, onPick }: StatusPickerProps) {
  return (
    <Actions opened={open} onBackdropClick={onClose}>
      <ActionsGroup>
        {BOOK_STATUSES.map((status) => (
          <ActionsButton
            key={status}
            onClick={() => {
              onPick(status)
              onClose()
            }}
          >
            {STATUS_LABELS[status]}
          </ActionsButton>
        ))}
      </ActionsGroup>
      <ActionsGroup>
        <ActionsButton onClick={onClose}>Cancelar</ActionsButton>
      </ActionsGroup>
    </Actions>
  )
}