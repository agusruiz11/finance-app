import { useState, useEffect } from 'react'
import { BrowserRouter, Routes, Route, NavLink, useLocation } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { Toaster } from 'react-hot-toast'
import { LayoutDashboard, CreditCard, Calendar, DollarSign, BarChart2, Settings, Sun, Moon } from 'lucide-react'

import Dashboard from './pages/Dashboard'
import Tarjetas from './pages/Tarjetas'
import GastosFijos from './pages/GastosFijos'
import USDCrypto from './pages/USDCrypto'
import Reportes from './pages/Reportes'
import SettingsPage from './pages/Settings'

const NAV_ITEMS = [
  { to: '/', icon: LayoutDashboard, label: 'Inicio' },
  { to: '/tarjetas', icon: CreditCard, label: 'Tarjetas' },
  { to: '/gastos-fijos', icon: Calendar, label: 'Fijos' },
  { to: '/usd-crypto', icon: DollarSign, label: 'USD' },
  { to: '/reportes', icon: BarChart2, label: 'Reportes' },
  { to: '/settings', icon: Settings, label: 'Config' },
]

function DarkModeToggle({ dark, onToggle }) {
  return (
    <button
      onClick={onToggle}
      className="p-2 rounded-xl hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-500 dark:text-neutral-400 transition-colors"
      aria-label="Toggle dark mode"
    >
      {dark ? <Sun size={18} /> : <Moon size={18} />}
    </button>
  )
}

function Header({ dark, onToggle }) {
  return (
    <header className="fixed top-0 left-0 right-0 z-30 bg-white/80 dark:bg-neutral-900/80 backdrop-blur-md border-b border-neutral-200 dark:border-neutral-800">
      <div className="max-w-2xl mx-auto px-4 h-14 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-indigo-600 flex items-center justify-center">
            <span className="text-white text-xs font-bold">G</span>
          </div>
          <span className="font-bold text-neutral-900 dark:text-white text-base">GastosApp</span>
        </div>

        <nav className="hidden md:flex items-center gap-1">
          {NAV_ITEMS.map(({ to, icon: Icon, label }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                `flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-indigo-600 text-white'
                    : 'text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800'
                }`
              }
            >
              <Icon size={15} />
              {label}
            </NavLink>
          ))}
        </nav>

        <DarkModeToggle dark={dark} onToggle={onToggle} />
      </div>
    </header>
  )
}

function BottomNav() {
  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/90 dark:bg-neutral-900/90 backdrop-blur-md border-t border-neutral-200 dark:border-neutral-800">
      <div className="flex items-center justify-around px-2 py-1">
        {NAV_ITEMS.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              `flex flex-col items-center gap-0.5 px-2 py-1.5 rounded-xl transition-colors ${
                isActive
                  ? 'text-indigo-600 dark:text-indigo-400'
                  : 'text-neutral-400 dark:text-neutral-500'
              }`
            }
          >
            <Icon size={20} />
            <span className="text-[10px] font-medium">{label}</span>
          </NavLink>
        ))}
      </div>
    </nav>
  )
}

function AnimatedRoutes() {
  const location = useLocation()
  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={location.pathname}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -8 }}
        transition={{ duration: 0.18, ease: 'easeOut' }}
      >
        <Routes location={location}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/tarjetas" element={<Tarjetas />} />
          <Route path="/gastos-fijos" element={<GastosFijos />} />
          <Route path="/usd-crypto" element={<USDCrypto />} />
          <Route path="/reportes" element={<Reportes />} />
          <Route path="/settings" element={<SettingsPage />} />
        </Routes>
      </motion.div>
    </AnimatePresence>
  )
}

export default function App() {
  const [dark, setDark] = useState(() => {
    const stored = localStorage.getItem('gastosapp-theme')
    if (stored) return stored === 'dark'
    return window.matchMedia('(prefers-color-scheme: dark)').matches
  })

  useEffect(() => {
    const root = document.documentElement
    if (dark) root.classList.add('dark')
    else root.classList.remove('dark')
    localStorage.setItem('gastosapp-theme', dark ? 'dark' : 'light')
  }, [dark])

  return (
    <BrowserRouter>
      <div className="min-h-screen bg-neutral-50 dark:bg-neutral-950 transition-colors">
        <Header dark={dark} onToggle={() => setDark(d => !d)} />
        <main className="pt-14 pb-20 md:pb-4 min-h-screen">
          <AnimatedRoutes />
        </main>
        <BottomNav />
        <Toaster
          position="top-center"
          toastOptions={{
            className: 'text-sm font-medium',
            style: { borderRadius: '12px', padding: '12px 16px' },
            duration: 2500,
          }}
        />
      </div>
    </BrowserRouter>
  )
}
