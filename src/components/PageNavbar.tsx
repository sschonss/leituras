import { Navbar, NavbarBackLink } from 'konsta/react'
import type { ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'

interface PageNavbarProps {
  title: string
  subtitle?: string
  back?: boolean
  right?: ReactNode
  large?: boolean
}

export function PageNavbar({
  title,
  subtitle,
  back,
  right,
  large,
}: PageNavbarProps) {
  const navigate = useNavigate()
  return (
    <Navbar
      large={large}
      title={title}
      subtitle={subtitle}
      left={
        back ? (
          <NavbarBackLink text="Voltar" showText onClick={() => navigate(-1)} />
        ) : undefined
      }
      right={right}
    />
  )
}