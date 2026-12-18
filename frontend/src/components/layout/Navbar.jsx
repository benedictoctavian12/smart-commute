import { useState, useEffect } from 'react'
import { Box, Zap } from 'lucide-react'
import { useLiteMode } from '../three/use3DPerformance'
import AuthModal from '../auth/AuthModal'
import NavBrand from './navbar/NavBrand'
import NavLinks from './navbar/NavLinks'
import NavActions from './navbar/NavActions'

export default function Navbar({ activeSection, onNavigate }) {
  const [isAuthOpen, setIsAuthOpen] = useState(false)
  const [scrollProgress, setScrollProgress] = useState(0)
  const { liteMode, toggleLiteMode } = useLiteMode()
  const [currentUser, setCurrentUser] = useState(() => {
    try {
      const saved = localStorage.getItem('smart_commute_user')
      return saved ? JSON.parse(saved) : null
    } catch {
      localStorage.removeItem('smart_commute_user')
      return null
    }
  })

  useEffect(() => {
    let rafId = null
    const updateProgress = () => {
      rafId = null
      const scrollTop = window.scrollY || document.documentElement.scrollTop || 0
      const docHeight = document.documentElement.scrollHeight - window.innerHeight
      const pct = docHeight > 0 ? Math.min(100, Math.max(0, (scrollTop / docHeight) * 100)) : 0
      setScrollProgress(pct)
    }

    const handleScroll = () => {
      if (rafId === null) {
        rafId = window.requestAnimationFrame(updateProgress)
      }
    }

    handleScroll()
    window.addEventListener('scroll', handleScroll, { passive: true })
    window.addEventListener('resize', handleScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', handleScroll)
      window.removeEventListener('resize', handleScroll)
      if (rafId !== null) window.cancelAnimationFrame(rafId)
    }
  }, [])

  const handleLogout = () => {
    localStorage.removeItem('smart_commute_user')
    setCurrentUser(null)
  }

  return (
    <>
      <header className="sticky top-0 z-[1100] w-full backdrop-blur-xl bg-slate-950/80 border-b border-slate-800/80 transition-colors">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <NavBrand onNavigateHome={() => onNavigate('beranda')} />
          <div className="hidden md:flex">
            <NavLinks activeSection={activeSection} onNavigate={onNavigate} />
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleLiteMode}
              title={
                liteMode
                  ? 'Mode Lite Aktif (WebGL Dimatikan untuk Hemat RAM) — Klik untuk Mode 3D'
                  : 'Mode 3D Aktif — Klik untuk Mode Lite Hemat RAM'
              }
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-[11px] font-mono font-bold border transition cursor-pointer ${
                liteMode
                  ? 'bg-emerald-500/15 text-emerald-300 border-emerald-400/45 shadow-sm shadow-emerald-500/15'
                  : 'bg-slate-900/90 text-sky-300 border-slate-700/80 hover:border-sky-400/50'
              }`}
            >
              {liteMode ? (
                <>
                  <Zap className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Lite</span>
                </>
              ) : (
                <>
                  <Box className="w-3.5 h-3.5 text-sky-400" />
                  <span>3D</span>
                </>
              )}
            </button>
            <NavActions
              currentUser={currentUser}
              onLogout={handleLogout}
              onOpenAuth={() => setIsAuthOpen(true)}
            />
          </div>
        </div>

        {/* Mobile Sticky Section Spy Bar */}
        <div className="md:hidden px-4 pb-2.5">
          <NavLinks activeSection={activeSection} onNavigate={onNavigate} compact />
        </div>

        {/* Luminous Scroll Progress Bar */}
        <div
          aria-hidden="true"
          className="absolute bottom-0 left-0 right-0 h-[2px] bg-slate-900/80 overflow-hidden"
        >
          <div
            className="h-full bg-gradient-to-r from-sky-400 via-indigo-400 to-emerald-400 shadow-[0_0_12px_rgba(56,189,248,0.85)] transition-[width] duration-75"
            style={{ width: `${scrollProgress}%` }}
          />
        </div>
      </header>

      <AuthModal
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
        onLoginSuccess={(user) => setCurrentUser(user)}
      />
    </>
  )
}
