import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Page, Block, Button, BlockTitle } from 'konsta/react'
import { PageNavbar } from '../components/PageNavbar'
import { decodeImportParam } from '../lib/aiImport'
import { BookCover } from '../components/BookCover'
import type { Book } from '../types/book'
import { importBooksLocal } from '../sync/engine'
import { useBooksContext } from '../context/BooksContext'

export function ImportPage() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const { refresh } = useBooksContext()
  const [books, setBooks] = useState<Book[]>([])
  const [error, setError] = useState('')

  useEffect(() => {
    const dados = params.get('dados')
    if (!dados) {
      setError('Link sem dados.')
      return
    }
    try {
      setBooks(decodeImportParam(dados))
    } catch {
      setError('Não foi possível ler os dados do link.')
    }
  }, [params])

  const confirm = async () => {
    await importBooksLocal(books)
    await refresh()
    if (books.length === 1) navigate(`/livro/${books[0].id}`)
    else navigate('/')
  }

  return (
    <Page>
      <PageNavbar title="Importar" back />
      {error ? (
        <Block className="text-center text-red-500 px-4">{error}</Block>
      ) : (
        <>
          <Block className="px-4">
            <BlockTitle>Confirmar importação</BlockTitle>
            <p className="text-sm opacity-70">
              {books.length} livro(s) prontos para adicionar à sua biblioteca.
            </p>
          </Block>
          <div className="px-4 space-y-3">
            {books.map((b) => (
              <div key={b.id} className="flex gap-3 items-center">
                <BookCover src={b.capa} titulo={b.titulo} className="w-12 h-16" />
                <div>
                  <p className="font-semibold">{b.titulo}</p>
                  <p className="text-sm opacity-70">{b.autores}</p>
                </div>
              </div>
            ))}
          </div>
          <Block className="px-4 mt-4">
            <Button large rounded onClick={confirm}>
              Adicionar à biblioteca
            </Button>
          </Block>
        </>
      )}
    </Page>
  )
}