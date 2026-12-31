import { useEffect, useMemo, useState } from 'react'
import { Page, Navbar, List, ListItem, BlockTitle } from 'konsta/react'
import { useBooksContext } from '../context/BooksContext'
import {
  computeGlobalInsights,
  readingCalendarCounts,
} from '../lib/globalInsights'
import { getAllProgress } from '../db'
import type { ProgressEntry } from '../types/book'
import { ReadingHeatmap } from '../components/ReadingHeatmap'
import { SectionHeader } from '../components/SectionHeader'
import { DataSafetyBanner } from '../components/DataSafetyBanner'
import { downloadBooksCsv } from '../lib/downloadCsv'

export function StatsPage() {
  const { books, loading } = useBooksContext()
  const [progress, setProgress] = useState<ProgressEntry[]>([])

  useEffect(() => {
    void getAllProgress().then(setProgress)
  }, [books])

  const insight = useMemo(
    () => computeGlobalInsights(books, progress),
    [books, progress],
  )

  return (
    <Page>
      <Navbar large title="Estatísticas" />
      <div className="px-4 pb-28">
        <DataSafetyBanner
          onExport={() => downloadBooksCsv(books)}
          className="mt-2"
        />
        {loading ? (
          <p className="text-center opacity-60 py-8">Carregando…</p>
        ) : (
          <>
            <SectionHeader>Resumo</SectionHeader>
            <List strongIos inset>
              <ListItem title="Livros na biblioteca" after={insight.totalBooks} />
              <ListItem
                title="Lendo agora"
                after={insight.readingNow}
              />
              <ListItem title="Concluídos" after={insight.completed} />
              <ListItem
                title="Páginas lidas (total)"
                after={insight.pagesReadTotal}
              />
              <ListItem
                title="Páginas por dia"
                after={
                  insight.pagesPerDay > 0
                    ? insight.pagesPerDay.toFixed(1)
                    : '—'
                }
              />
              <ListItem
                title="Média dias p/ terminar"
                after={
                  insight.avgDaysToFinish != null
                    ? insight.avgDaysToFinish.toFixed(0)
                    : '—'
                }
              />
              <ListItem
                title="Maior livro (páginas)"
                after={
                  insight.longestBook
                    ? `${insight.longestBook.titulo.slice(0, 28)}… (${insight.longestBook.paginas})`
                    : '—'
                }
              />
            </List>

            <SectionHeader>Sequência</SectionHeader>
            <List strongIos inset>
              <ListItem
                title="Sequência atual"
                after={
                  insight.currentStreak > 0
                    ? `${insight.currentStreak} dia(s)`
                    : '—'
                }
              />
              <ListItem
                title="Melhor sequência"
                after={`${insight.bestStreak} dia(s)`}
              />
            </List>

            <BlockTitle className="mt-4">Calendário de leitura</BlockTitle>
            <ReadingHeatmap counts={readingCalendarCounts(progress)} />

            <SectionHeader>Livros por mês (concluídos)</SectionHeader>
            <List strongIos inset>
              {insight.booksPerMonth.length === 0 ? (
                <ListItem title="Nenhum livro concluído ainda" />
              ) : (
                insight.booksPerMonth.map((row) => (
                  <ListItem
                    key={row.month}
                    title={formatMonth(row.month)}
                    after={String(row.count)}
                  />
                ))
              )}
            </List>
          </>
        )}
      </div>
    </Page>
  )
}

function formatMonth(ym: string) {
  const [y, m] = ym.split('-')
  const d = new Date(Number(y), Number(m) - 1, 1)
  return d.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })
}