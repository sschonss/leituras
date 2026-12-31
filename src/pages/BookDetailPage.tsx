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

  const year =
    book.publicado_em?.slice(0, 4) ||
    (book.publicado_em ? book.publicado_em : '')

  const save = async (next: Book) => {
    await persistBookWithSync(next)
    setBook(next)
    await refresh()
  }

  const updatePage = async (pagina: number) => {
    const current = (await db.livros.get(book.id)) ?? book
    const capped =
      current.paginas > 0 ? Math.min(pagina, current.paginas) : pagina
    const next = {
      ...current,
      pagina_atual: capped,
      atualizado_em: nowIso(),
    }
    await save(next)
    await persistProgressWithSync({
      id: uuidv4(),
      livro_id: current.id,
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

  return (
    <Page>
      <div className="relative mb-2">
        <div
          className="absolute inset-x-0 top-0 h-56 sm:h-64 overflow-hidden pointer-events-none"
          aria-hidden
        >
          {book.capa ? (
            <img
              src={book.capa}
              alt=""
              className="w-full h-full object-cover scale-125 blur-3xl opacity-75"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-indigo-600 to-violet-900" />
          )}
          <div className="absolute inset-0 bg-gradient-to-b from-black/30 via-ios-light-surface/60 to-ios-light-surface dark:via-ios-dark-surface/70 dark:to-ios-dark-surface" />
        </div>
        <div className="relative z-10">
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
          <div className="px-4 pb-3 flex gap-4 items-end">
            <BookCover
              src={book.capa}
              titulo={book.titulo}
              className="w-24 h-36 cover-shadow shrink-0"
            />
            <div className="min-w-0 pb-1">
              <p className="text-[11px] font-semibold uppercase tracking-wide opacity-65">
                {STATUS_LABELS[book.status]}
              </p>
              <h1 className="text-2xl font-bold leading-tight line-clamp-3 mt-0.5">
                {book.titulo}
              </h1>
              <p className="text-sm opacity-75 line-clamp-1 mt-1">{book.autores}</p>
            </div>
          </div>
          <div className="px-4 flex flex-wrap gap-2 pb-1">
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
        </div>
      </div>
      {book.paginas > 0 || book.pagina_atual > 0 ? (
        <>
          <SectionHeader>Progresso</SectionHeader>
          <div className="px-4 pb-2">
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
            <div className="flex gap-2 mt-3 items-stretch">
              <div className="flex flex-1 rounded-xl border border-black/10 dark:border-white/15 overflow-hidden divide-x divide-black/10 dark:divide-white/15">
                {[
                  { label: '−1', delta: -1 },
                  { label: '+1', delta: 1 },
                  { label: '+10', delta: 10 },
                ].map((step) => (
                  <button
                    key={step.label}
                    type="button"
                    className="flex-1 py-2.5 text-sm font-semibold text-indigo-600 dark:text-indigo-400 active:bg-black/5 dark:active:bg-white/5"
                    onClick={() =>
                      updatePage(
                        step.delta > 0
                          ? book.pagina_atual + step.delta
                          : Math.max(0, book.pagina_atual + step.delta),
                      )
                    }
                  >
                    {step.label}
                  </button>
                ))}
              </div>
              <Button
                small
                rounded
                outline
                className="shrink-0 min-w-[5.5rem] !text-indigo-600 dark:!text-indigo-300"
                onClick={markFinished}
              >
                Terminei
              </Button>
            </div>
            <p className="text-sm opacity-60 mt-2">
              Página {book.pagina_atual}
              {book.paginas ? ` de ${book.paginas}` : ''}
            </p>
          </div>
        </>
      ) : null}
      <SectionHeader>Histórico de páginas</SectionHeader>
      <ProgressHistoryChart entries={history} />
      <SectionHeader>Avaliação</SectionHeader>
      <div className="px-4">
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
      </div>
      {book.descricao ? (
        <>
          <SectionHeader>Sinopse</SectionHeader>
          <div className="px-4 pb-2">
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
          </div>
        </>
      ) : null}
      <List strongIos inset outlineIos>
        {book.isbn ? <ListItem title="ISBN" after={book.isbn} /> : null}
        {book.inicio ? <ListItem title="Início" after={book.inicio} /> : null}
        {book.fim ? <ListItem title="Conclusão" after={book.fim} /> : null}
      </List>
      <Block className="px-4 flex flex-col gap-2 pb-6">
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