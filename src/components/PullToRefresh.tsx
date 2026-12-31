import { useRef, useState, type ReactNode } from 'react'
import { Preloader } from 'konsta/react'

interface PullToRefreshProps {
  onRefresh: () => Promise<void>
  children: ReactNode
}

export function PullToRefresh({ onRefresh, children }: PullToRefreshProps) {
  const startY = useRef(0)
  const [pull, setPull] = useState(0)
  const [refreshing, setRefreshing] = useState(false)

  const trigger = async () => {
    setRefreshing(true)
    try {
      await onRefresh()
    } finally {
      setRefreshing(false)
      setPull(0)
    }
  }

  return (
    <div
      onTouchStart={(e) => {
        if (window.scrollY <= 0) startY.current = e.touches[0].clientY
      }}
      onTouchMove={(e) => {
        if (window.scrollY > 0 || refreshing) return
        const delta = e.touches[0].clientY - startY.current
        if (delta > 0) setPull(Math.min(72, delta * 0.45))
      }}
      onTouchEnd={() => {
        if (pull > 48 && !refreshing) void trigger()
        else setPull(0)
      }}
    >
      <div
        className="flex justify-center overflow-hidden transition-[height] duration-150"
        style={{ height: refreshing ? 44 : pull > 8 ? pull : 0 }}
      >
        {refreshing || pull > 24 ? <Preloader className="scale-75" /> : null}
      </div>
      {children}
    </div>
  )
}