import { Button } from 'konsta/react'
import type { BookStatus } from '../types/book'
import { STATUS_LABELS } from '../types/book'

const COPY: Record<
  BookStatus,
  { title: string; body: string; cta: string }
> = {
  lendo: {
    title: 'Nada em leitura',
    body: 'Escolha um livro da fila ou adicione um título novo.',
    cta: 'Adicionar livro',
  },
  proximas: {
    title: 'Fila vazia',
    body: 'Organize o que você pretende ler em seguida.',
    cta: 'Buscar na estante',
  },
  quero_ler: {
    title: 'Sua wishlist',
    body: 'Guarde títulos que despertam curiosidade.',
    cta: 'Adicionar à wishlist',
  },
  lidos: {
    title: 'Ainda sem concluídos',
    body: 'Quando terminar um livro, ele aparece aqui com sua nota.',
    cta: 'Registrar leitura',
  },
}

interface LibraryEmptyProps {
  status: BookStatus
  onAction: () => void
}

export function LibraryEmpty({ status, onAction }: LibraryEmptyProps) {
  const c = COPY[status]
  return (
    <div className="px-6 py-10 flex flex-col items-center text-center">
      <svg
        width="120"
        height="96"
        viewBox="0 0 120 96"
        className="mb-5 opacity-90"
        aria-hidden
      >
        <rect
          x="16"
          y="20"
          width="88"
          height="64"
          rx="8"
          className="fill-indigo-500/15 stroke-indigo-500/40"
          strokeWidth="2"
        />
        <path
          d="M60 20v64M28 32h24M68 32h24M28 48h20M72 48h20"
          className="stroke-indigo-500/50"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>
      <p className="text-lg font-semibold">{c.title}</p>
      <p className="text-sm opacity-60 mt-2 max-w-xs">{c.body}</p>
      <p className="text-xs opacity-40 mt-1">{STATUS_LABELS[status]}</p>
      <Button large rounded className="mt-6" onClick={onAction}>
        {c.cta}
      </Button>
    </div>
  )
}