import { useState, useEffect } from 'react'
import NavBrand from './navbar/NavBrand'

const NAV_ITEMS = [
  { id: 'beranda', label: 'Beranda' },
  { id: 'simulasi', label: 'Simulasi' },
  { id: 'metodologi', label: 'Cara Kerja' },
]

export default function Navbar({ activeSection = 'beranda', onNavigate }) {
  const [scrollProgress, setScrollProgress] = useState(0)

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

  const activeIndex = Math.max(
    0,
    NAV_ITEMS.findIndex((item) => item.id === activeSection)
  )

  return (
    <header className="sticky top-0 z-[1100] w-full bg-[#0e1013]/85 backdrop-blur-md border-b border-white/10">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
        <NavBrand onNavigateHome={() => onNavigate('beranda')} />

        {/* Editorial Nav Tabs with Sliding Active Underline */}
        <nav aria-label="Navigasi Utama" className="relative grid grid-cols-3 w-[234px] sm:w-[276px]">
          {NAV_ITEMS.map((item) => {
            const isActive = item.id === activeSection
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`relative py-2 text-xs sm:text-[13px] font-medium text-center transition-colors duration-200 cursor-pointer ${
                  isActive ? 'text-zinc-50' : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                {item.label}
              </button>
            )
          })}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-0 left-0 h-[2px] w-1/3 px-4 transition-transform duration-300 ease-out"
            style={{ transform: `translateX(${activeIndex * 100}%)` }}
          >
            <span className="block h-full w-full rounded-full bg-emerald-500" />
          </span>
        </nav>

        <button
          type="button"
          onClick={() => onNavigate('simulasi')}
          className="hidden sm:inline-flex items-center px-3.5 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/30 text-xs font-medium transition-colors cursor-pointer"
        >
          Coba Rute
        </button>
      </div>

      {/* Hairline Scroll Progress Bar */}
      <div
        aria-hidden="true"
        className="absolute bottom-0 left-0 right-0 h-[1px] bg-white/[0.04] overflow-hidden"
      >
        <div
          className="h-full bg-emerald-500/75 transition-[width] duration-75"
          style={{ width: `${scrollProgress}%` }}
        />
      </div>
    </header>
  )
}
