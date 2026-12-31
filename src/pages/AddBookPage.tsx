import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Page,
  Block,
  List,
  ListInput,
  Button,
  Segmented,
  SegmentedButton,
  Toast,
} from 'konsta/react'
import { searchVolumes } from '../api/bookSearch'
import { fetchOpenLibraryByIsbn, enrichVolume } from '../api/openLibrary'
import { searchGoogleBooks } from '../api/googleBooks'
import { BarcodeScanner } from '../components/BarcodeScanner'
import { BookCover } from '../components/BookCover'
import { SectionHeader } from '../components/SectionHeader'
import { SearchSkeleton } from '../components/SearchSkeleton'
import { buildAiPrompt, parseAiJson } from '../lib/aiImport'
import { createBook } from '../lib/bookFactory'
import type { VolumeResult } from '../api/googleBooks'
import { importBooksLocal } from '../sync/engine'
import { useBooksContext } from '../context/BooksContext'
import { PageNavbar } from '../components/PageNavbar'
import { useDebounce } from '../hooks/useDebounce'

type Mode = 'busca' | 'manual' | 'ia'

export function AddBookPage() {
  const navigate = useNavigate()
  const { refresh } = useBooksContext()
  const [mode, setMode] = useState<Mode>('busca')
  const [query, setQuery] = useState('')
  const debouncedQuery = useDebounce(query, 450)
  const [loading, setLoading] = useState(false)
  const [results, setResults] = useState<VolumeResult[]>([])
  const [scan, setScan] = useState(false)
  const [toast, setToast] = useState('')
  const [copied, setCopied] = useState(false)
  useEffect(() => {
    if (!toast) return
    const t = window.setTimeout(() => setToast(''), 2500)
    return () => window.clearTimeout(t)
  }, [toast])
  const [aiJson, setAiJson] = useState('')
  const [aiError, setAiError] = useState('')
  const [form, setForm] = useState(createBook())
  const searchGenRef = useRef(0)

  const runSearch = async (term: string) => {
    const gen = ++searchGenRef.current
    const q = term.trim()
    if (!q) {
      if (gen !== searchGenRef.current) return
      setResults([])
      setLoading(false)
      return
    }
    setLoading(true)
    try {
      const hits = await searchVolumes(q)
      if (gen !== searchGenRef.current) return
      setResults(hits)
    } catch {
      if (gen !== searchGenRef.current) return
      setResults([])
    } finally {
      if (gen === searchGenRef.current) setLoading(false)
    }
  }

  useEffect(() => {
    if (mode !== 'busca') return
    void runSearch(debouncedQuery)
    return () => {
      searchGenRef.current += 1
    }
  }, [debouncedQuery, mode])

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
    setCopied(true)
    setToast('Prompt copiado')
    window.setTimeout(() => setCopied(false), 2000)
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
          <div className="px-4">
            <List strongIos inset outlineIos>
              <ListInput
                label="Título ou ISBN"
                inputId="busca-livro"
                type="search"
                placeholder="Ex.: Senhor dos Anéis"
                value={query}
                onInput={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key !== 'Enter') return
                  e.preventDefault()
                  void runSearch(query)
                }}
              />
            </List>
          </div>
          <Block className="flex gap-2 px-4">
            <Button rounded large className="flex-1" onClick={() => runSearch(query)}>
              Buscar
            </Button>
            <Button rounded large outline onClick={() => setScan(true)}>
              Escanear
            </Button>
          </Block>
          {loading ? <SearchSkeleton /> : null}
          {!loading && results.length === 0 && debouncedQuery.trim() ? (
            <p className="text-center text-sm opacity-50 py-6">Nenhum resultado.</p>
          ) : null}
          <div className="px-4 space-y-2 pb-6">
            {results.map((r) => (
              <button
                key={`${r.id}-${r.isbn}`}
                type="button"
                className="w-full flex gap-3 p-3 rounded-2xl border border-black/5 dark:border-white/10 bg-ios-light-surface-1 dark:bg-ios-dark-surface-1 text-left active:scale-[0.99] transition-transform"
                onClick={() => addVolume(r)}
              >
                <BookCover src={r.capa} titulo={r.titulo} className="w-14 h-[4.25rem] cover-shadow" />
                <div className="min-w-0 flex-1">
                  <p className="font-semibold leading-snug line-clamp-2">{r.titulo}</p>
                  <p className="text-sm opacity-65 line-clamp-1">{r.autores}</p>
                  {r.paginas ? (
                    <p className="text-xs opacity-45 mt-1">{r.paginas} págs.</p>
                  ) : null}
                </div>
              </button>
            ))}
          </div>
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
        <Block className="px-4 space-y-4">
          <SectionHeader>Preencher com IA</SectionHeader>
          <ol className="text-sm space-y-3 opacity-80 list-decimal list-inside">
            <li>Copie o prompt com os campos do livro.</li>
            <li>Cole no ChatGPT, Grok ou Gemini e peça só o JSON.</li>
            <li>Valide o JSON aqui e importe para a biblioteca.</li>
          </ol>
          <Button outline rounded onClick={copyPrompt}>
            {copied ? 'Copiado ✓' : 'Copiar prompt'}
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
              let v: VolumeResult | null = null
              try {
                const g = await searchGoogleBooks(`isbn:${isbn}`)
                v = g[0] ?? null
              } catch {
                v = null
              }
              const ol = await fetchOpenLibraryByIsbn(isbn)
              if (v && ol) v = enrichVolume(v, ol)
              else if (!v && ol) v = ol
              if (v) await addVolume(v)
              else {
                setToast('ISBN não encontrado')
                await runSearch(isbn)
              }
            })()
          }}
        />
      ) : null}
      <Toast opened={Boolean(toast)}>{toast}</Toast>
    </Page>
  )
}