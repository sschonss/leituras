import type { LucideIcon } from 'lucide-react'
import {
  BookMarked,
  BookOpen,
  ChevronRight,
  Plus,
  BarChart3,
  Settings,
  ArrowLeftRight,
  ScanLine,
  Sparkles,
  SquarePen,
  Ellipsis,
} from 'lucide-react'
import type { SVGProps } from 'react'

const map = {
  book: BookOpen,
  book_fill: BookMarked,
  chart_bar_fill: BarChart3,
  gear: Settings,
  chevron_right: ChevronRight,
  plus: Plus,
  arrow_2_squarepath: ArrowLeftRight,
  scan: ScanLine,
  sparkles: Sparkles,
  square_and_pencil: SquarePen,
  ellipsis: Ellipsis,
} as const satisfies Record<string, LucideIcon>

export type AppIconName = keyof typeof map

interface AppIconProps extends SVGProps<SVGSVGElement> {
  name: AppIconName
  size?: number
  strokeWidth?: number
}

export function AppIcon({
  name,
  size = 22,
  strokeWidth = 2,
  className = '',
  ...rest
}: AppIconProps) {
  const Icon = map[name] ?? BookOpen
  return (
    <Icon
      width={size}
      height={size}
      strokeWidth={strokeWidth}
      className={className}
      aria-hidden
      {...rest}
    />
  )
}