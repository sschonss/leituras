import { HashRouter, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { App as KonstaApp, Tabbar, TabbarLink } from 'konsta/react'
import { Icon } from 'konsta/react'
import { BooksProvider } from './context/BooksContext'
import { HomePage } from './pages/HomePage'
import { BookDetailPage } from './pages/BookDetailPage'
import { AddBookPage } from './pages/AddBookPage'
import { StatsPage } from './pages/StatsPage'
import { SettingsPage } from './pages/SettingsPage'
import { ImportPage } from './pages/ImportPage'
import { useEffect } from 'react'

function ThemeSync() {
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const apply = () => {
      document.documentElement.classList.toggle('dark', mq.matches)
    }
    apply()
    mq.addEventListener('change', apply)
    return () => mq.removeEventListener('change', apply)
  }, [])
  return null
}

function Shell() {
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
    <KonstaApp theme="ios" safeAreas>
      <ThemeSync />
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
        <Tabbar
          labels
          className="bottom-tab-safe"
          icons
        >
          <TabbarLink
            active={tabIndex === 0}
            onClick={() => navigate('/')}
            icon={<Icon ios="book_fill" material="menu_book" />}
            label="Biblioteca"
          />
          <TabbarLink
            active={tabIndex === 1}
            onClick={() => navigate('/estatisticas')}
            icon={<Icon ios="chart_bar_fill" material="bar_chart" />}
            label="Estatísticas"
          />
          <TabbarLink
            active={tabIndex === 2}
            onClick={() => navigate('/configuracoes')}
            icon={<Icon ios="gear" material="settings" />}
            label="Ajustes"
          />
        </Tabbar>
      ) : null}
    </KonstaApp>
  )
}

export default function App() {
  return (
    <BooksProvider>
      <HashRouter>
        <Shell />
      </HashRouter>
    </BooksProvider>
  )
}