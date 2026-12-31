import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Page,
  Block,
  BlockTitle,
  List,
  ListInput,
  Button,
  Segmented,
  SegmentedButton,
  Preloader,
  Toast,
} from 'konsta/react'
import { searchGoogleBooks } from '../api/googleBooks'
import { fetchOpenLibraryByIsbn, searchOpenLibrary, enrichVolume } from '../api/openLibrary'
import { BarcodeScanner } from '../components/BarcodeScanner'
import { BookCover } from '../components/BookCover'
import { buildAiPrompt, parseAiJson } from '../lib/aiImport'
import { createBook } from '../lib/bookFactory'
import type { VolumeResult } from '../api/googleBooks'
import { importBooksLocal } from '../sync/engine'
import { useBooksContext } from '../context/BooksContext'
import { PageNavbar } from '../components/PageNavbar'

type Mode = 'busca' | 'manual' | 'ia'

export function AddBookPage() {
  const navigate = useNavigate()
  const { refresh } = useBooksContext()
  const [mode, setMode] = useState<Mode>('busca')
  const [query, setQuery] = useState('')
  const [loading, setLoading] = useState(false)
  const [results, setResults] = useState<VolumeResult[]>([])
  const [scan, setScan] = useState(false)
  const [toast, setToast] = useState('')
  useEffect(() => {
    if (!toast) return
    const t = window.setTimeout(() => setToast(''), 2500)
    return () => window.clearTimeout(t)
  }, [toast])
  const [aiJson, setAiJson] = useState('')
  const [aiError, setAiError] = useState('')
  const [form, setForm] = useState(createBook())

  const runSearch = async () => {
    setLoading(true)
    try {
      const field = document.getElementById('busca-livro') as HTMLInputElement | null
      const term = field?.value?.trim() || query.trim()
      let hits = await searchGoogleBooks(term || ' ')
      if (hits.length === 0) {
        hits = await searchOpenLibrary(term)
      } else {
        hits = await Promise.all(
          hits.map(async (h) => {
            if (h.capa && h.paginas) return h
            const ol = h.isbn
              ? await fetchOpenLibraryByIsbn(h.isbn)
              : null
            return enrichVolume(h, ol)
          }),
        )
      }
      setResults(hits)
    } finally {
      setLoading(false)
    }
  }

  const addVolume = async (v: VolumeResult) => {
    const book = createBook({
      titulo: v.titulo,
      autores: v.autores,
      capa: v.capa,
      paginas: v.paginas,
      editora: v.editora,
      publicado_em: v.publicado_em,
      idioma: v.idioma,
      categorias: v.categorias,
      descricao: v.descricao,
      isbn: v.isbn,
    })
    await importBooksLocal([book])
    await refresh()
    navigate(`/livro/${book.id}`)
  }

  const saveManual = async () => {
    if (!form.titulo.trim()) {
      setToast('Informe o título')
      return
    }
    await importBooksLocal([form])
    await refresh()
    navigate(`/livro/${form.id}`)
  }

  const applyAi = async () => {
    setAiError('')
    try {
      const books = parseAiJson(aiJson)
      await importBooksLocal(books)
      await refresh()
      navigate(books.length === 1 ? `/livro/${books[0].id}` : '/')
    } catch {
      setAiError('JSON inválido ou fora do esquema esperado.')
    }
  }

  const copyPrompt = async () => {
    const prompt = buildAiPrompt(form.titulo || query, form.isbn)
    await navigator.clipboard.writeText(prompt)
    setToast('Prompt copiado')
  }

  return (
    <Page>
      <PageNavbar title="Adicionar" back />
      <Block className="px-4">
        <Segmented strong rounded>
          <SegmentedButton active={mode === 'busca'} onClick={() => setMode('busca')}>
            Busca
          </SegmentedButton>
          <SegmentedButton active={mode === 'manual'} onClick={() => setMode('manual')}>
            Manual
          </SegmentedButton>
          <SegmentedButton active={mode === 'ia'} onClick={() => setMode('ia')}>
            IA
          </SegmentedButton>
        </Segmented>
      </Block>
      {mode === 'busca' ? (
        <>
          <List strongIos inset outlineIos>
            <ListInput
              label="Título ou ISBN"
              inputId="busca-livro"
              type="text"
              placeholder="Ex.: Senhor dos Anéis"
              value={query}
              onInput={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') void runSearch()
              }}
            />
          </List>
          <Block className="flex gap-2 px-4">
            <Button rounded large className="flex-1" onClick={runSearch}>
              Buscar
            </Button>
            <Button rounded large outline onClick={() => setScan(true)}>
              Escanear
            </Button>
          </Block>
          {loading ? (
            <Block className="text-center">
              <Preloader />
            </Block>
          ) : null}
          <List strongIos inset outlineIos>
            {results.map((r) => (
              <button
                key={r.id}
                type="button"
                className="w-full text-left flex gap-3 p-4 border-b border-black/5 dark:border-white/10"
                onClick={() => addVolume(r)}
              >
                <BookCover src={r.capa} titulo={r.titulo} className="w-12 h-16" />
                <div>
                  <p className="font-semibold">{r.titulo}</p>
                  <p className="text-sm opacity-70">{r.autores}</p>
                </div>
              </button>
            ))}
          </List>
        </>
      ) : null}
      {mode === 'manual' ? (
        <>
          <List strongIos inset outlineIos>
            <ListInput
              label="Título"
              type="text"
              value={form.titulo}
              onInput={(e) => setForm({ ...form, titulo: e.target.value })}
            />
            <ListInput
              label="Autores"
              type="text"
              value={form.autores}
              onInput={(e) => setForm({ ...form, autores: e.target.value })}
            />
            <ListInput
              label="ISBN"
              type="text"
              value={form.isbn}
              onInput={(e) => setForm({ ...form, isbn: e.target.value })}
            />
            <ListInput
              label="Páginas"
              type="number"
              value={String(form.paginas || '')}
              onInput={(e) =>
                setForm({ ...form, paginas: Number(e.target.value) || 0 })
              }
            />
            <ListInput
              label="URL da capa"
              type="url"
              value={form.capa}
              onInput={(e) => setForm({ ...form, capa: e.target.value })}
            />
          </List>
          <Block className="px-4">
            <Button large rounded onClick={saveManual}>
              Salvar
            </Button>
          </Block>
        </>
      ) : null}
      {mode === 'ia' ? (
        <Block className="px-4 space-y-3">
          <BlockTitle>Preencher com IA</BlockTitle>
          <p className="text-sm opacity-70">
            Copie o prompt abaixo para o ChatGPT, Grok ou Gemini. Cole o JSON retornado no campo.
          </p>
          <Button outline rounded onClick={copyPrompt}>
            Copiar prompt
          </Button>
          <textarea
            className="w-full min-h-40 rounded-xl border border-black/10 dark:border-white/10 bg-transparent p-3 text-sm"
            placeholder="Cole o JSON aqui"
            value={aiJson}
            onChange={(e) => setAiJson(e.target.value)}
          />
          {aiError ? <p className="text-sm text-red-500">{aiError}</p> : null}
          <Button large rounded onClick={applyAi}>
            Importar JSON
          </Button>
        </Block>
      ) : null}
      {scan ? (
        <BarcodeScanner
          onClose={() => setScan(false)}
          onDetected={(isbn) => {
            setScan(false)
            setQuery(isbn)
            setMode('busca')
            void (async () => {
              setQuery(isbn)
              const g = await searchGoogleBooks(`isbn:${isbn}`)
              let v = g[0] ?? null
              const ol = await fetchOpenLibraryByIsbn(isbn)
              if (v && ol) v = enrichVolume(v, ol)
              else if (!v && ol) v = ol
              if (v) await addVolume(v)
              else {
                setToast('ISBN não encontrado')
                await runSearch()
              }
            })()
          }}
        />
      ) : null}
      <Toast opened={Boolean(toast)}>{toast}</Toast>
    </Page>
  )
}