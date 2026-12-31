import { useEffect, useMemo, useState } from 'react'
import { Page, Card } from 'konsta/react'
import { PageNavbar } from '../components/PageNavbar'
import { SectionHeader } from '../components/SectionHeader'
import { ProgressRing } from '../components/ProgressRing'
import { useBooksContext } from '../context/BooksContext'
import {
  booksFinishedPerMonth,
  computeStats,
  topAuthors,
} from '../lib/stats'
import {
  averageDaysToFinish,
  longestBook,
  overallPagesPerDay,
  readingCalendarCounts,
} from '../lib/globalInsights'
import { getAllProgress } from '../db'
import type { ProgressEntry } from '../types/book'
import { ReadingHeatmap } from '../components/ReadingHeatmap'
import { loadAppSettings } from '../lib/appSettings'

const MONTHS = [
  'Jan',
  'Fev',
  'Mar',
  'Abr',
  'Mai',
  'Jun',
  'Jul',
  'Ago',
  'Set',
  'Out',
  'Nov',
  'Dez',
]

export function StatsPage() {
  const { books, progress, loading } = useBooksContext()
  const [allProgress, setAllProgress] = useState<ProgressEntry[]>(progress)

  useEffect(() => {
    void getAllProgress().then(setAllProgress)
  }, [books, progress])

  const year = new Date().getFullYear()
  const goal = loadAppSettings().yearlyGoal
  const stats = useMemo(
    () => computeStats(books, allProgress, year),
    [books, allProgress, year],
  )
  const monthly = useMemo(
    () => booksFinishedPerMonth(books, year),
    [books, year],
  )
  const authors = useMemo(() => topAuthors(books, 5), [books])
  const goalPct =
    goal > 0 ? Math.min(100, Math.round((stats.lidosAno / goal) * 100)) : 0

  const pagesPerDay = overallPagesPerDay(books, allProgress)
  const avgDays = averageDaysToFinish(books)
  const longest = longestBook(books)
  const maxMonth = Math.max(...monthly, 1)

  return (
    <Page>
      <PageNavbar large title="Estatísticas" subtitle={String(year)} />
      <div className="pb-40">
        {loading ? (
          <p className="text-center opacity-60 py-8">Carregando…</p>
        ) : (
          <>
            <div className="px-4 flex gap-3 items-center pb-3">
              <ProgressRing percent={goalPct} size={92} stroke={7} showLabel />
              <div>
                <p className="text-sm opacity-55">Meta anual</p>
                <p className="text-[2rem] leading-none font-bold tabular-nums">
                  {stats.lidosAno}/{goal}
                </p>
                <p className="text-sm opacity-55">livros concluídos</p>
              </div>
            </div>
            <div className="px-4 grid grid-cols-2 gap-2.5">
              <Card className="p-3 rounded-2xl border border-black/5 dark:border-white/10">
                <p className="text-[10px] uppercase tracking-wide opacity-50">
                  Páginas/dia
                </p>
                <p className="text-[1.75rem] leading-tight font-bold text-indigo-600 dark:text-indigo-400 tabular-nums">
                  {pagesPerDay != null ? pagesPerDay.toFixed(1) : '—'}
                </p>
              </Card>
              <Card className="p-3 rounded-2xl border border-black/5 dark:border-white/10">
                <p className="text-[10px] uppercase tracking-wide opacity-50">
                  Sequência
                </p>
                <p className="text-[1.75rem] leading-tight font-bold tabular-nums">
                  {stats.sequencia} dias
                </p>
              </Card>
              <Card className="p-3 rounded-2xl border border-black/5 dark:border-white/10">
                <p className="text-[10px] uppercase tracking-wide opacity-50">
                  Nota média
                </p>
                <p className="text-[1.75rem] leading-tight font-bold text-amber-500 tabular-nums">
                  {stats.notaMedia !== null ? stats.notaMedia.toFixed(1) : '—'}
                </p>
              </Card>
              <Card className="p-3 rounded-2xl border border-black/5 dark:border-white/10">
                <p className="text-[10px] uppercase tracking-wide opacity-50">
                  Média dias
                </p>
                <p className="text-[1.75rem] leading-tight font-bold tabular-nums">
                  {avgDays != null ? Math.round(avgDays) : '—'}
                </p>
              </Card>
            </div>
            {longest ? (
              <div className="px-4 mt-3 mb-1">
                <Card className="p-3 rounded-2xl border border-black/5 dark:border-white/10">
                  <p className="text-[10px] uppercase tracking-wide opacity-50">
                    Maior livro
                  </p>
                  <p className="text-lg font-bold tabular-nums">
                    {longest.paginas} págs.
                  </p>
                  <p className="text-sm opacity-70 line-clamp-2 break-words">
                    {longest.titulo}
                  </p>
                </Card>
              </div>
            ) : null}
            <SectionHeader>Livros por mês</SectionHeader>
            <div className="px-4 flex items-end gap-1.5 h-32 mb-3">
              {monthly.map((count, i) => (
                <div
                  key={MONTHS[i]}
                  className="flex-1 flex flex-col items-center gap-1 min-w-0"
                >
                  <div
                    className="w-full max-w-[18px] rounded-t bg-indigo-500/80"
                    style={{ height: `${Math.max(8, (count / maxMonth) * 100)}%` }}
                  />
                  <span className="text-[9px] opacity-45">{MONTHS[i]}</span>
                </div>
              ))}
            </div>
            <SectionHeader>Calendário de leitura</SectionHeader>
            <ReadingHeatmap counts={readingCalendarCounts(allProgress)} />
            {authors.length > 0 ? (
              <>
                <SectionHeader>Autores mais lidos</SectionHeader>
                <ul className="mx-4 mb-2 rounded-2xl border border-black/5 dark:border-white/10 bg-ios-light-surface-1 dark:bg-ios-dark-surface-1 divide-y divide-black/5 dark:divide-white/10 overflow-hidden">
                  {authors.map((a) => (
                    <li
                      key={a.name}
                      className="flex justify-between px-4 py-3 text-sm gap-3"
                    >
                      <span className="font-medium truncate min-w-0">
                        {a.name}
                      </span>
                      <span className="opacity-50 tabular-nums shrink-0">
                        {a.count}
                      </span>
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <div className="h-4" />
            )}
          </>
        )}
      </div>
    </Page>
  )
}