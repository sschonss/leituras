import type { ProgressEntry } from '../types/book'

interface ProgressLogListProps {
  entries: ProgressEntry[]
  onEdit: (entry: ProgressEntry) => void
  onDelete: (id: string) => void
}

export function ProgressLogList({
  entries,
  onEdit,
  onDelete,
}: ProgressLogListProps) {
  if (entries.length === 0) {
    return (
      <p className="px-4 text-sm opacity-50 pb-2">
        Registre páginas para ver o histórico.
      </p>
    )
  }
  return (
    <ul className="mx-4 mb-4 rounded-2xl border border-black/5 dark:border-white/10 divide-y divide-black/5 dark:divide-white/10 overflow-hidden">
      {[...entries]
        .sort((a, b) => b.data.localeCompare(a.data))
        .map((entry) => (
          <li
            key={entry.id}
            className="flex items-center gap-3 px-3 py-2.5 bg-ios-light-surface-1 dark:bg-ios-dark-surface-1"
          >
            <button
              type="button"
              className="flex-1 text-left min-w-0"
              onClick={() => onEdit(entry)}
            >
              <p className="text-sm font-semibold tabular-nums">
                Página {entry.pagina}
              </p>
              <p className="text-xs opacity-55">
                {new Date(entry.data).toLocaleString('pt-BR', {
                  dateStyle: 'short',
                  timeStyle: 'short',
                })}
              </p>
            </button>
            <button
              type="button"
              className="text-xs font-semibold text-red-500 px-2 py-1"
              onClick={() => onDelete(entry.id)}
            >
              Excluir
            </button>
          </li>
        ))}
    </ul>
  )
}