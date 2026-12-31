import { useMemo } from 'react'
import { Page, Block, Card, BlockTitle } from 'konsta/react'
import { PageNavbar } from '../components/PageNavbar'
import { useBooksContext } from '../context/BooksContext'
import { computeStats } from '../lib/stats'

export function StatsPage() {
  const { books, progress } = useBooksContext()
  const year = new Date().getFullYear()
  const stats = useMemo(
    () => computeStats(books, progress, year),
    [books, progress, year],
  )

  const cards = [
    { label: 'Lidos em ' + year, value: String(stats.lidosAno) },
    { label: 'Páginas lidas', value: stats.paginasAno.toLocaleString('pt-BR') },
    { label: 'Sequência (dias)', value: String(stats.sequencia) },
    {
      label: 'Nota média',
      value: stats.notaMedia !== null ? stats.notaMedia.toFixed(1) : '—',
    },
  ]

  return (
    <Page>
      <PageNavbar title="Estatísticas" />
      <Block className="px-4 grid grid-cols-2 gap-3">
        {cards.map((c) => (
          <Card key={c.label} className="p-4">
            <BlockTitle className="text-xs uppercase opacity-60 mb-1">
              {c.label}
            </BlockTitle>
            <p className="text-3xl font-bold">{c.value}</p>
          </Card>
        ))}
      </Block>
    </Page>
  )
}