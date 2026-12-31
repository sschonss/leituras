import type { ReactNode } from 'react'

export function SectionHeader({
  children,
  className = '',
}: {
  children: ReactNode
  className?: string
}) {
  return (
    <h2
      className={`mx-4 text-[13px] font-semibold uppercase tracking-wide text-black/45 dark:text-white/45 mb-2 mt-2 first:mt-0 ${className}`}
    >
      {children}
    </h2>
  )
}