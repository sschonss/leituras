import { Sheet, Block, Button, List, ListInput } from 'konsta/react'
import { useEffect, useState } from 'react'
import type { Book } from '../types/book'

interface BookEditSheetProps {
  open: boolean
  book: Book
  onClose: () => void
  onSave: (book: Book) => void
}

export function BookEditSheet({
  open,
  book,
  onClose,
  onSave,
}: BookEditSheetProps) {
  const [draft, setDraft] = useState(book)
  useEffect(() => {
    if (open) setDraft(book)
  }, [open, book])

  return (
    <Sheet
      opened={open}
      onBackdropClick={onClose}
      className="pb-safe"
    >
      <div className="pb-safe max-h-[min(88vh,640px)] overflow-y-auto">
        <Block className="text-center">
          <div className="w-10 h-1 rounded-full bg-black/15 dark:bg-white/20 mx-auto mb-3" />
          <p className="text-lg font-bold">Editar livro</p>
        </Block>
        <List strongIos inset outlineIos>
          <ListInput
            label="Título"
            type="text"
            value={draft.titulo}
            onInput={(e) => setDraft({ ...draft, titulo: e.target.value })}
          />
          <ListInput
            label="Autores"
            type="text"
            value={draft.autores}
            onInput={(e) => setDraft({ ...draft, autores: e.target.value })}
          />
          <ListInput
            label="Páginas"
            type="number"
            value={draft.paginas ? String(draft.paginas) : ''}
            onInput={(e) =>
              setDraft({
                ...draft,
                paginas: Number(e.target.value) || 0,
              })
            }
          />
          <ListInput
            label="URL da capa"
            type="url"
            value={draft.capa}
            onInput={(e) => setDraft({ ...draft, capa: e.target.value })}
          />
        </List>
        <Block className="px-4 flex flex-col gap-2 pb-6">
          <Button large rounded onClick={() => onSave(draft)}>
            Salvar
          </Button>
          <Button large rounded clear onClick={onClose}>
            Cancelar
          </Button>
        </Block>
      </div>
    </Sheet>
  )
}