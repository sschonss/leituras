export function SearchSkeleton() {
  return (
    <div className="px-4 space-y-3 animate-pulse">
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="flex gap-3 items-center">
          <div className="w-12 h-16 rounded-lg bg-black/10 dark:bg-white/10" />
          <div className="flex-1 space-y-2">
            <div className="h-4 w-3/4 rounded bg-black/10 dark:bg-white/10" />
            <div className="h-3 w-1/2 rounded bg-black/8 dark:bg-white/8" />
          </div>
        </div>
      ))}
    </div>
  )
}