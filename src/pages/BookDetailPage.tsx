import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  Page,
  Block,
  BlockTitle,
  Button,
  List,
  ListItem,
  Progressbar,
  Range,
  Link,
} from 'konsta/react'
import { AppIcon } from '../components/AppIcon'
import { PageNavbar } from '../components/PageNavbar'
import { db } from '../db'
import { BookCover } from '../components/BookCover'
import { StarRating } from '../components/StarRating'
import { StatusPicker } from '../components/StatusPicker'
import type { Book, BookStatus } from '../types/book'
import {
  applyStatusDates,
  nowIso,
  progressPercent,
} from '../lib/bookFactory'
import { v4 as uuidv4 } from 'uuid'
import {
  persistBookWithSync,
  persistDeleteWithSync,
  persistProgressWithSync,
} from '../sync/engine'
import { useBooksContext } from '../context/BooksContext'
import { STATUS_LABELS } from '../types/book'

export function BookDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { refresh } = useBooksContext()
  const [book, setBook] = useState<Book | null>(null)
  const [statusOpen, setStatusOpen] = useState(false)
  const [resenha, setResenha] = useState('')

  useEffect(() => {
    if (!id) return
    void db.livros.get(id).then((b) => {
      setBook(b ?? null)
      if (b) setResenha(b.resenha)
    })
  }, [id])

  if (!book) {
    return (
      <Page>
        <PageNavbar title="Livro" back />
        <Block className="text-center opacity-60">Livro não encontrado.</Block>
      </Page>
    )
  }

  const pct = progressPercent(book)

  const save = async (next: Book) => {
    await persistBookWithSync(next)
    setBook(next)
    await refresh()
  }

  const updatePage = async (pagina: number) => {
    const next = {
      ...book,
      pagina_atual: pagina,
      atualizado_em: nowIso(),
    }
    await save(next)
    await persistProgressWithSync({
      id: uuidv4(),
      livro_id: book.id,
      pagina,
      data: new Date().toISOString(),
    })
  }

  const changeStatus = async (status: BookStatus) => {
    let next = applyStatusDates(book, status, book.status)
    if (status === 'proximas') next = { ...next, ordem: Date.now() }
    await save(next)
  }

  const remove = async () => {
    await persistDeleteWithSync(book.id)
    await refresh()
    navigate('/')
  }

  return (
    <Page>
      <PageNavbar
        title={book.titulo}
        subtitle={book.autores}
        back
        right={
          <Link iconOnly onClick={() => setStatusOpen(true)}>
            <AppIcon name="arrow_2_squarepath" size={22} />
          </Link>
        }
      />
      <Block className="flex gap-4 px-4">
        <BookCover
          src={book.capa}
          titulo={book.titulo}
          className="w-28 h-40 shrink-0 cover-shadow"
        />
        <div className="flex-1 min-w-0">
          <p className="text-sm opacity-70">{STATUS_LABELS[book.status]}</p>
          {book.paginas > 0 ? (
            <>
              <p className="text-2xl font-bold mt-1">{pct}%</p>
              <Progressbar progress={pct / 100} className="mt-2" />
              <p className="text-sm mt-1 opacity-70">
                Página {book.pagina_atual} de {book.paginas}
              </p>
            </>
          ) : null}
        </div>
      </Block>
      {book.status === 'lendo' || book.pagina_atual > 0 ? (
        <Block className="px-4">
          <BlockTitle>Página atual</BlockTitle>
          <Range
            value={book.pagina_atual}
            min={0}
            max={Math.max(book.paginas, book.pagina_atual, 1)}
            step={1}
            onInput={(e) => {
              const v = Number(e.target.value)
              setBook({ ...book, pagina_atual: v })
            }}
            onChange={(e) => {
              void updatePage(Number(e.target.value))
            }}
          />
          <div className="flex gap-2 mt-2">
            <Button small rounded outline onClick={() => updatePage(Math.max(0, book.pagina_atual - 1))}>
              −1
            </Button>
            <Button small rounded outline onClick={() => updatePage(book.pagina_atual + 1)}>
              +1
            </Button>
            <Button small rounded outline onClick={() => updatePage(book.pagina_atual + 10)}>
              +10
            </Button>
          </div>
        </Block>
      ) : null}
      <Block className="px-4">
        <BlockTitle>Avaliação</BlockTitle>
        <StarRating
          value={book.nota ?? 0}
          onChange={(nota) => save({ ...book, nota, atualizado_em: nowIso() })}
        />
        <textarea
          className="mt-3 w-full min-h-24 rounded-xl border border-black/10 dark:border-white/10 bg-transparent p-3 text-sm"
          placeholder="Resenha ou notas"
          value={resenha}
          onChange={(e) => setResenha(e.target.value)}
          onBlur={() => {
            if (resenha !== book.resenha) {
              void save({ ...book, resenha, atualizado_em: nowIso() })
            }
          }}
        />
      </Block>
      {book.descricao ? (
        <Block className="px-4">
          <BlockTitle>Sinopse</BlockTitle>
          <p className="text-sm leading-relaxed opacity-80">{book.descricao}</p>
        </Block>
      ) : null}
      <List strongIos inset outlineIos>
        {book.isbn ? <ListItem title="ISBN" after={book.isbn} /> : null}
        {book.editora ? <ListItem title="Editora" after={book.editora} /> : null}
        {book.publicado_em ? <ListItem title="Publicação" after={book.publicado_em} /> : null}
        {book.inicio ? <ListItem title="Início" after={book.inicio} /> : null}
        {book.fim ? <ListItem title="Conclusão" after={book.fim} /> : null}
      </List>
      <Block className="px-4 flex flex-col gap-2 pb-8">
        <Button large rounded onClick={() => setStatusOpen(true)}>
          Mover para outra lista
        </Button>
        <Button
          large
          rounded
          className="!bg-red-500 active:!bg-red-600 !text-white"
          onClick={remove}
        >
          Excluir livro
        </Button>
      </Block>
      {statusOpen ? (
        <StatusPicker
          open
          onClose={() => setStatusOpen(false)}
          onPick={changeStatus}
        />
      ) : null}
    </Page>
  )
}