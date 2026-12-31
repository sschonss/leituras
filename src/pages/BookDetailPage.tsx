import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  Page,
  Block,
  Button,
  List,
  ListItem,
  Range,
  Link,
  Dialog,
  DialogButton,
} from 'konsta/react'
import { AppIcon } from '../components/AppIcon'
import { PageNavbar } from '../components/PageNavbar'
import { SectionHeader } from '../components/SectionHeader'
import { db } from '../db'
import { BookCover } from '../components/BookCover'
import { StarRating } from '../components/StarRating'
import { StatusPicker } from '../components/StatusPicker'
import { ProgressHistoryChart } from '../components/ProgressHistoryChart'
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
  const { refresh, progressForBook } = useBooksContext()
  const [book, setBook] = useState<Book | null>(null)
  const [statusOpen, setStatusOpen] = useState(false)
  const [resenha, setResenha] = useState('')
  const [expandedDesc, setExpandedDesc] = useState(false)
  const [ratePrompt, setRatePrompt] = useState(false)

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
  const history = progressForBook(book.id)
  const desc =
    book.descricao.length > 240 && !expandedDesc
      ? `${book.descricao.slice(0, 240)}…`
      : book.descricao

  const save = async (next: Book) => {
    await persistBookWithSync(next)
    setBook(next)
    await refresh()
  }

  const updatePage = async (pagina: number) => {
    const capped = book.paginas > 0 ? Math.min(pagina, book.paginas) : pagina
    const next = {
      ...book,
      pagina_atual: capped,
      atualizado_em: nowIso(),
    }
    await save(next)
    await persistProgressWithSync({
      id: uuidv4(),
      livro_id: book.id,
      pagina: capped,
      data: new Date().toISOString(),
    })
  }

  const changeStatus = async (status: BookStatus) => {
    let next = applyStatusDates(book, status, book.status)
    if (status === 'proximas') next = { ...next, ordem: Date.now() }
    await save(next)
  }

  const markFinished = async () => {
    let next = applyStatusDates(book, 'lidos', book.status)
    next = {
      ...next,
      pagina_atual: book.paginas || book.pagina_atual,
      atualizado_em: nowIso(),
    }
    await save(next)
    setRatePrompt(true)
  }

  const remove = async () => {
    await persistDeleteWithSync(book.id)
    await refresh()
    navigate('/')
  }

  const year = book.publicado_em?.slice(0, 4)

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
      <div className="relative h-44 overflow-hidden -mt-2">
        {book.capa ? (
          <img
            src={book.capa}
            alt=""
            className="absolute inset-0 w-full h-full object-cover scale-110 blur-2xl opacity-70"
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-indigo-600 to-violet-800" />
        )}
        <div className="absolute inset-0 bg-gradient-to-b from-black/10 via-transparent to-ios-light-surface dark:to-ios-dark-surface" />
        <div className="absolute bottom-3 left-4 right-4 flex gap-4 items-end">
          <BookCover
            src={book.capa}
            titulo={book.titulo}
            className="w-24 h-36 cover-shadow"
          />
          <div className="min-w-0 pb-1">
            <p className="text-xs font-semibold uppercase tracking-wide opacity-70">
              {STATUS_LABELS[book.status]}
            </p>
            <h1 className="text-2xl font-bold leading-tight line-clamp-2">
              {book.titulo}
            </h1>
            <p className="text-sm opacity-80 line-clamp-1">{book.autores}</p>
          </div>
        </div>
      </div>
      <div className="px-4 flex flex-wrap gap-2 -mt-1">
        {book.paginas ? (
          <span className="text-xs font-medium px-3 py-1 rounded-full bg-black/5 dark:bg-white/10">
            {book.paginas} páginas
          </span>
        ) : null}
        {book.editora ? (
          <span className="text-xs font-medium px-3 py-1 rounded-full bg-black/5 dark:bg-white/10">
            {book.editora}
          </span>
        ) : null}
        {year ? (
          <span className="text-xs font-medium px-3 py-1 rounded-full bg-black/5 dark:bg-white/10">
            {year}
          </span>
        ) : null}
      </div>
      {book.paginas > 0 || book.pagina_atual > 0 ? (
        <Block className="px-4 mt-4">
          <SectionHeader>Progresso</SectionHeader>
          <p className="text-4xl font-bold tabular-nums">{pct}%</p>
          <Range
            className="mt-3"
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
          <div className="flex gap-2 mt-3 flex-wrap">
            <Button
              small
              rounded
              outline
              onClick={() => updatePage(Math.max(0, book.pagina_atual - 1))}
            >
              −1
            </Button>
            <Button
              small
              rounded
              outline
              onClick={() => updatePage(book.pagina_atual + 1)}
            >
              +1
            </Button>
            <Button
              small
              rounded
              outline
              onClick={() => updatePage(book.pagina_atual + 10)}
            >
              +10
            </Button>
            <Button small rounded className="!bg-indigo-600 !text-white" onClick={markFinished}>
              Terminei
            </Button>
          </div>
          <p className="text-sm opacity-60 mt-2">
            Página {book.pagina_atual}
            {book.paginas ? ` de ${book.paginas}` : ''}
          </p>
        </Block>
      ) : null}
      <SectionHeader>Histórico de páginas</SectionHeader>
      <ProgressHistoryChart entries={history} />
      <Block className="px-4 mt-4">
        <SectionHeader>Avaliação</SectionHeader>
        <StarRating
          size={38}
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
          <SectionHeader>Sinopse</SectionHeader>
          <p className="text-[15px] leading-relaxed opacity-85">{desc}</p>
          {book.descricao.length > 240 ? (
            <button
              type="button"
              className="text-indigo-600 dark:text-indigo-400 text-sm font-semibold mt-2"
              onClick={() => setExpandedDesc((v) => !v)}
            >
              {expandedDesc ? 'Mostrar menos' : 'Ler mais'}
            </button>
          ) : null}
        </Block>
      ) : null}
      <List strongIos inset outlineIos>
        {book.isbn ? <ListItem title="ISBN" after={book.isbn} /> : null}
        {book.inicio ? <ListItem title="Início" after={book.inicio} /> : null}
        {book.fim ? <ListItem title="Conclusão" after={book.fim} /> : null}
      </List>
      <Block className="px-4 flex flex-col gap-2 pb-10">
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
      <Dialog
        opened={ratePrompt}
        title="Livro concluído"
        content={
          <div className="text-center">
            <p className="mb-4 opacity-70">Como você avalia esta leitura?</p>
            <StarRating
              size={40}
              value={book.nota ?? 0}
              onChange={(nota) => {
                void save({ ...book, nota, atualizado_em: nowIso() })
                setRatePrompt(false)
              }}
            />
          </div>
        }
        onBackdropClick={() => setRatePrompt(false)}
        buttons={<DialogButton onClick={() => setRatePrompt(false)}>Depois</DialogButton>}
      />
    </Page>
  )
}