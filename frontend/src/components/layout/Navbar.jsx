import { useState, useEffect } from 'react'
import { Box, Zap } from 'lucide-react'
import { useLiteMode } from '../three/use3DPerformance'
import NavBrand from './navbar/NavBrand'

export default function Navbar({ onNavigate }) {
  const [scrollProgress, setScrollProgress] = useState(0)
  const { liteMode, toggleLiteMode } = useLiteMode()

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

  return (
    <header className="sticky top-0 z-[1100] w-full backdrop-blur-xl bg-slate-950/75 border-b border-slate-800/75 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
        <NavBrand onNavigateHome={() => onNavigate('beranda')} />

        <button
          type="button"
          onClick={toggleLiteMode}
          title={
            liteMode
              ? 'Mode Lite Aktif (WebGL Dimatikan untuk Hemat RAM) — Klik untuk Mode 3D'
              : 'Mode 3D Aktif — Klik untuk Mode Lite Hemat RAM'
          }
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-mono font-bold border transition cursor-pointer ${
            liteMode
              ? 'bg-emerald-500/15 text-emerald-300 border-emerald-400/45 shadow-sm shadow-emerald-500/15 hover:bg-emerald-500/25'
              : 'bg-sky-500/15 text-sky-300 border-sky-400/50 shadow-sm shadow-sky-500/15 hover:bg-sky-500/25'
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
  )
}
