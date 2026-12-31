import { HashRouter, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { App as KonstaApp, Tabbar, TabbarLink } from 'konsta/react'
import { BooksProvider } from './context/BooksContext'
import { HomePage } from './pages/HomePage'
import { BookDetailPage } from './pages/BookDetailPage'
import { AddBookPage } from './pages/AddBookPage'
import { StatsPage } from './pages/StatsPage'
import { SettingsPage } from './pages/SettingsPage'
import { ImportPage } from './pages/ImportPage'
import { useEffect, useState } from 'react'
import { AppIcon } from './components/AppIcon'
import { PwaUpdateProvider } from './pwa/PwaUpdateProvider'
import { PwaUpdateBanner } from './components/PwaUpdateBanner'
import { E2E_BUILD_MARKER } from './lib/buildInfo'

function useSystemDark() {
  const [dark, setDark] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-color-scheme: dark)').matches
      : false,
  )
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const apply = () => {
      setDark(mq.matches)
      document.documentElement.classList.toggle('dark', mq.matches)
    }
    apply()
    mq.addEventListener('change', apply)
    return () => mq.removeEventListener('change', apply)
  }, [])
  return dark
}

function Shell() {
  const dark = useSystemDark()
  const location = useLocation()
  const navigate = useNavigate()
  const hideTabbar =
    location.pathname.startsWith('/livro/') ||
    location.pathname.startsWith('/adicionar') ||
    location.pathname.startsWith('/importar')

  const tabIndex =
    location.pathname === '/estatisticas'
      ? 1
      : location.pathname === '/configuracoes'
        ? 2
        : 0

  return (
    <KonstaApp theme="ios" safeAreas dark={dark}>
      <span
        data-e2e-build={E2E_BUILD_MARKER}
        className="sr-only"
        aria-hidden
      />
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/livro/:id" element={<BookDetailPage />} />
        <Route path="/adicionar" element={<AddBookPage />} />
        <Route path="/estatisticas" element={<StatsPage />} />
        <Route path="/configuracoes" element={<SettingsPage />} />
        <Route path="/importar" element={<ImportPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      {!hideTabbar ? (
        <Tabbar labels icons className="!fixed bottom-0 left-0 right-0 z-30">
          <TabbarLink
            active={tabIndex === 0}
            onClick={() => navigate('/')}
            icon={<AppIcon name="book_fill" size={24} />}
            label="Biblioteca"
          />
          <TabbarLink
            active={tabIndex === 1}
            onClick={() => navigate('/estatisticas')}
            icon={<AppIcon name="chart_bar_fill" size={24} />}
            label="Estatísticas"
          />
          <TabbarLink
            active={tabIndex === 2}
            onClick={() => navigate('/configuracoes')}
            icon={<AppIcon name="gear" size={24} />}
            label="Ajustes"
          />
        </Tabbar>
      ) : null}
      <PwaUpdateBanner />
    </KonstaApp>
  )
}

export default function App() {
  return (
    <PwaUpdateProvider>
      <BooksProvider>
        <HashRouter>
          <Shell />
        </HashRouter>
      </BooksProvider>
    </PwaUpdateProvider>
  )
}