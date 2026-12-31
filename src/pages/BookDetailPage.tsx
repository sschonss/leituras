import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  Page,
  Block,
  List,
  ListItem,
  Range,
  Link,
  Dialog,
  DialogButton,
  Actions,
  ActionsGroup,
  ActionsButton,
} from 'konsta/react'
import { AppIcon } from '../components/AppIcon'
import { PageNavbar } from '../components/PageNavbar'
import { SectionHeader } from '../components/SectionHeader'
import { db } from '../db'
import { BookCover } from '../components/BookCover'
import { StarRating } from '../components/StarRating'
import { StatusPicker } from '../components/StatusPicker'
import { ProgressHistoryChart } from '../components/ProgressHistoryChart'
import { PageStepper } from '../components/PageStepper'
import { BookEditSheet } from '../components/BookEditSheet'
import { FinishCelebration } from '../components/FinishCelebration'
import { ProgressLogList } from '../components/ProgressLogList'
import type { Book, BookStatus, ProgressEntry } from '../types/book'
import {
  applyStatusDates,
  nowIso,
  progressPercent,
} from '../lib/bookFactory'
import { v4 as uuidv4 } from 'uuid'
import {
  persistBookWithSync,
  persistDeleteWithSync,
  persistDeleteProgressWithSync,
  persistProgressWithSync,
} from '../sync/engine'
import { useBooksContext } from '../context/BooksContext'
import { STATUS_LABELS } from '../types/book'
import { computeBookInsights } from '../lib/bookInsights'
import { formatReadingDateLabel } from '../lib/formatReadingDate'

export function BookDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { refresh, progressForBook } = useBooksContext()
  const [book, setBook] = useState<Book | null>(null)
  const [statusOpen, setStatusOpen] = useState(false)
  const [editOpen, setEditOpen] = useState(false)
  const [resenha, setResenha] = useState('')
  const [expandedDesc, setExpandedDesc] = useState(false)
  const [ratePrompt, setRatePrompt] = useState(false)
  const [celebrate, setCelebrate] = useState(false)
  const [pageEditing, setPageEditing] = useState(false)
  const [pageDraft, setPageDraft] = useState('')
  const [logEdit, setLogEdit] = useState<ProgressEntry | null>(null)
  const [collapsed, setCollapsed] = useState(false)
  const [moreOpen, setMoreOpen] = useState(false)
  const inicioRef = useRef<HTMLInputElement>(null)
  const fimRef = useRef<HTMLInputElement>(null)
  useEffect(() => {
    if (!id) return
    void db.livros.get(id).then((b) => {
      setBook(b ?? null)
      if (b) setResenha(b.resenha)
    })
  }, [id])

  useEffect(() => {
    const onScroll = () => {
      setCollapsed(window.scrollY > 48)
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [book])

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
  const insights = computeBookInsights(book, history)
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

  const applyPageDelta = (delta: number) => {
    const next =
      delta > 0
        ? book.pagina_atual + delta
        : Math.max(0, book.pagina_atual + delta)
    void updatePage(next)
  }

  const changeStatus = async (status: BookStatus) => {
    let next = applyStatusDates(book, status, book.status)
    if (status === 'proximas') next = { ...next, ordem: Date.now() }
    await save(next)
    setStatusOpen(false)
  }

  const markFinished = async () => {
    let next = applyStatusDates(book, 'lidos', book.status)
    next = {
      ...next,
      pagina_atual: book.paginas || book.pagina_atual,
      atualizado_em: nowIso(),
    }
    await save(next)
    setCelebrate(true)
    setRatePrompt(true)
  }

  const remove = async () => {
    await persistDeleteWithSync(book.id)
    await refresh()
    navigate('/')
  }

  const setDateField = async (field: 'inicio' | 'fim', value: string) => {
    await save({ ...book, [field]: value, atualizado_em: nowIso() })
  }

  const clearDateField = async (field: 'inicio' | 'fim') => {
    await save({ ...book, [field]: '', atualizado_em: nowIso() })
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
            large={false}
            title={collapsed ? book.titulo : ''}
            back
            right={
              <div className="navbar-detail-actions flex items-center gap-2.5 pr-0.5">
                <Link
                  iconOnly
                  aria-label="Editar livro"
                  onClick={() => setEditOpen(true)}
                >
                  <AppIcon name="square_and_pencil" size={20} />
                </Link>
                <Link
                  iconOnly
                  aria-label="Mais ações"
                  onClick={() => setMoreOpen(true)}
                >
                  <AppIcon name="ellipsis" size={22} />
                </Link>
              </div>
            }
          />
          <div className="px-4 pb-3 flex gap-4 items-end">
            <BookCover
              src={book.capa}
              titulo={book.titulo}
              className="w-24 h-36 cover-shadow shrink-0"
            />
            <div className="min-w-0 pb-1 flex-1">
              <button
                type="button"
                className="text-[11px] font-semibold uppercase tracking-wide opacity-65 text-left"
                onClick={() => setStatusOpen(true)}
              >
                {STATUS_LABELS[book.status]}
              </button>
              <h1 className="text-2xl font-bold leading-tight line-clamp-3 mt-0.5">
                {book.titulo}
              </h1>
              <p className="text-sm opacity-75 line-clamp-1 mt-1">{book.autores}</p>
            </div>
          </div>
          <div className="px-4 flex flex-wrap gap-2 pb-1 items-center">
            <button
              type="button"
              className="text-xs font-medium px-3 py-1 rounded-full bg-black/5 dark:bg-white/10"
              onClick={() => setEditOpen(true)}
            >
              {book.paginas > 0
                ? `${book.paginas} páginas`
                : 'Definir páginas'}
            </button>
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
      <SectionHeader>Leitura</SectionHeader>
      <div className="px-4 grid grid-cols-2 gap-2 pb-2">
        <div className="rounded-xl border border-black/5 dark:border-white/10 p-3">
          <p className="text-[10px] uppercase opacity-50">Páginas/dia</p>
          <p className="text-lg font-bold tabular-nums">
            {insights.pagesPerDay ?? '—'}
          </p>
        </div>
        <div className="rounded-xl border border-black/5 dark:border-white/10 p-3">
          <p className="text-[10px] uppercase opacity-50">Dias lendo</p>
          <p className="text-lg font-bold tabular-nums">{insights.daysReading}</p>
        </div>
        <div className="rounded-xl border border-black/5 dark:border-white/10 p-3">
          <p className="text-[10px] uppercase opacity-50">Faltam</p>
          <p className="text-lg font-bold tabular-nums">
            {book.paginas > 0 ? insights.pagesLeft : '—'}
          </p>
        </div>
        <div className="rounded-xl border border-black/5 dark:border-white/10 p-3">
          <p className="text-[10px] uppercase opacity-50">Previsão</p>
          <p className="text-sm font-bold tabular-nums leading-tight">
            {insights.estimatedFinish
              ? new Date(insights.estimatedFinish).toLocaleDateString('pt-BR')
              : '—'}
          </p>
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
              <PageStepper onDelta={applyPageDelta} />
              <button
                type="button"
                className="shrink-0 min-w-[5.5rem] px-3 py-2.5 rounded-xl text-sm font-semibold border border-indigo-500/40 text-indigo-600 dark:text-indigo-300 bg-transparent active:bg-indigo-500/10"
                onClick={() => void markFinished()}
              >
                Terminei
              </button>
            </div>
            <div className="mt-2 text-sm opacity-70 flex flex-wrap items-center gap-1">
              <span>Página</span>
              {pageEditing ? (
                <input
                  type="number"
                  autoFocus
                  className="w-16 border-b border-indigo-500 bg-transparent tabular-nums outline-none"
                  value={pageDraft}
                  onChange={(e) => setPageDraft(e.target.value)}
                  onBlur={() => {
                    setPageEditing(false)
                    const v = Number(pageDraft)
                    if (!Number.isNaN(v)) void updatePage(v)
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') (e.target as HTMLInputElement).blur()
                  }}
                />
              ) : (
                <button
                  type="button"
                  className="font-semibold tabular-nums text-indigo-600 dark:text-indigo-300"
                  onClick={() => {
                    setPageDraft(String(book.pagina_atual))
                    setPageEditing(true)
                  }}
                >
                  {book.pagina_atual}
                </button>
              )}
              {book.paginas ? <span>de {book.paginas}</span> : null}
            </div>
          </div>
        </>
      ) : null}
      <SectionHeader>Datas</SectionHeader>
      <List strongIos inset outlineIos className="mb-2">
        <ListItem
          link
          title={`Comecei em ${book.inicio ? formatReadingDateLabel(book.inicio) : '—'}`}
          onClick={() => {
            const el = inicioRef.current
            if (!el) return
            if (typeof el.showPicker === 'function') el.showPicker()
            else el.click()
          }}
        />
        <ListItem
          link
          title={`Terminei em ${book.fim ? formatReadingDateLabel(book.fim) : '—'}`}
          onClick={() => {
            const el = fimRef.current
            if (!el) return
            if (typeof el.showPicker === 'function') el.showPicker()
            else el.click()
          }}
        />
      </List>
      <input
        ref={inicioRef}
        type="date"
        className="sr-only"
        tabIndex={-1}
        value={book.inicio?.slice(0, 10) ?? ''}
        onChange={(e) => void setDateField('inicio', e.target.value)}
      />
      <input
        ref={fimRef}
        type="date"
        className="sr-only"
        tabIndex={-1}
        value={book.fim?.slice(0, 10) ?? ''}
        onChange={(e) => void setDateField('fim', e.target.value)}
      />
      <SectionHeader>Histórico de páginas</SectionHeader>
      <ProgressHistoryChart entries={history} />
      <ProgressLogList
        entries={history}
        onEdit={(entry) => setLogEdit(entry)}
        onDelete={(entryId) => void persistDeleteProgressWithSync(entryId).then(refresh)}
      />
      <SectionHeader className="!mt-4">Avaliação</SectionHeader>
      <div className="px-4 pb-2">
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
      </List>
      <Block className="px-4 flex flex-col gap-2 pb-28">
        <button
          type="button"
          className="w-full py-3.5 rounded-xl bg-red-500 text-white font-semibold active:opacity-90"
          onClick={() => void remove()}
        >
          Excluir livro
        </button>
      </Block>
      {statusOpen ? (
        <StatusPicker
          open
          onClose={() => setStatusOpen(false)}
          onPick={changeStatus}
        />
      ) : null}
      {moreOpen ? (
        <Actions opened onBackdropClick={() => setMoreOpen(false)}>
          <ActionsGroup>
            <ActionsButton
              onClick={() => {
                setMoreOpen(false)
                setStatusOpen(true)
              }}
            >
              Mover para outra lista
            </ActionsButton>
            {book.inicio ? (
              <ActionsButton
                onClick={() => {
                  setMoreOpen(false)
                  void clearDateField('inicio')
                }}
              >
                Limpar data de início
              </ActionsButton>
            ) : null}
            {book.fim ? (
              <ActionsButton
                onClick={() => {
                  setMoreOpen(false)
                  void clearDateField('fim')
                }}
              >
                Limpar data de conclusão
              </ActionsButton>
            ) : null}
          </ActionsGroup>
          <ActionsGroup>
            <ActionsButton onClick={() => setMoreOpen(false)}>
              Cancelar
            </ActionsButton>
          </ActionsGroup>
        </Actions>
      ) : null}
      <BookEditSheet
        open={editOpen}
        book={book}
        onClose={() => setEditOpen(false)}
        onSave={(next) => {
          void save({ ...next, atualizado_em: nowIso() }).then(() =>
            setEditOpen(false),
          )
        }}
      />
      <FinishCelebration
        show={celebrate}
        title={book.titulo}
        onDone={() => setCelebrate(false)}
      />
      {logEdit ? (
      <Dialog
        opened
        title="Editar registro"
        content={
          logEdit ? (
            <div className="space-y-3">
              <label className="block text-sm">
                Página
                <input
                  type="number"
                  className="mt-1 w-full rounded-lg border border-black/10 dark:border-white/15 p-2 bg-transparent"
                  value={logEdit.pagina}
                  onChange={(e) =>
                    setLogEdit({
                      ...logEdit,
                      pagina: Number(e.target.value) || 0,
                    })
                  }
                />
              </label>
              <label className="block text-sm">
                Data
                <input
                  type="datetime-local"
                  className="mt-1 w-full rounded-lg border border-black/10 dark:border-white/15 p-2 bg-transparent"
                  value={logEdit.data.slice(0, 16)}
                  onChange={(e) =>
                    setLogEdit({
                      ...logEdit,
                      data: new Date(e.target.value).toISOString(),
                    })
                  }
                />
              </label>
            </div>
          ) : null
        }
        onBackdropClick={() => setLogEdit(null)}
        buttons={
          <>
            <DialogButton onClick={() => setLogEdit(null)}>Cancelar</DialogButton>
            <DialogButton
              onClick={() => {
                if (!logEdit) return
                void persistProgressWithSync(logEdit).then(() => {
                  setLogEdit(null)
                  return refresh()
                })
              }}
            >
              Salvar
            </DialogButton>
          </>
        }
      />
      ) : null}
      {ratePrompt ? (
      <Dialog
        opened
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
      ) : null}
    </Page>
  )
}