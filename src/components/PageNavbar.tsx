import { Navbar, NavbarBackLink } from 'konsta/react'
import type { ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'

interface PageNavbarProps {
  title: string
  subtitle?: string
  back?: boolean
  right?: ReactNode
}

export function PageNavbar({ title, subtitle, back, right }: PageNavbarProps) {
  const navigate = useNavigate()
  return (
    <Navbar
      title={title}
      subtitle={subtitle}
      className="safe-pt"
      left={
        back ? (
          <NavbarBackLink text="Voltar" showText onClick={() => navigate(-1)} />
        ) : undefined
      }
      right={right}
    />
  )
}