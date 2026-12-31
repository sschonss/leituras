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
      <PageNavbar large title="Estatísticas" subtitle={String(year)} />
      <Block className="px-4 pt-2 grid grid-cols-2 gap-3">
        {cards.map((c) => (
          <Card
            key={c.label}
            className="p-4 rounded-2xl shadow-sm border border-black/5 dark:border-white/10 bg-ios-light-surface-1 dark:bg-ios-dark-surface-1"
          >
            <BlockTitle className="text-[11px] font-semibold tracking-wide uppercase opacity-50 mb-2">
              {c.label}
            </BlockTitle>
            <p className="text-[2rem] leading-none font-bold tabular-nums text-brand">
              {c.value}
            </p>
          </Card>
        ))}
      </Block>
    </Page>
  )
}