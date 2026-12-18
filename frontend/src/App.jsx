import { useCallback, useEffect, useState } from 'react'
import Navbar from './components/layout/Navbar'
import SideNavRail from './components/layout/SideNavRail'
import {
  CorridorDriftBackdrop,
  SectionRule,
  SignalLatticeBackdrop,
} from './components/layout/SectionBackdrops'
import Home from './components/home/Home'
import Simulator from './components/simulator/Simulator'
import Methodology from './components/methodology/Methodology'
import GlassyLoader from './components/layout/GlassyLoader'
import LiteModeProvider from './components/three/LiteModeProvider'
import { useLiteMode } from './components/three/use3DPerformance'
import { useCommuteSimulator } from './hooks/UseCommuteSimulator'

const SECTION_IDS = ['beranda', 'simulasi', 'metodologi']

function LiteModeToggle() {
  const { liteMode, toggleLiteMode } = useLiteMode()
  return (
    <button
      type="button"
      onClick={toggleLiteMode}
      aria-pressed={liteMode}
      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-white/10 bg-[#13161b] hover:bg-[#181c22] text-[11px] text-zinc-400 hover:text-zinc-200 transition-colors cursor-pointer"
      title="Aktifkan Lite Mode untuk menonaktifkan animasi latar belakang"
    >
      <span
        className={`w-1.5 h-1.5 rounded-full ${
          liteMode ? 'bg-zinc-500' : 'bg-emerald-400 animate-live-breath'
        }`}
      />
      <span>{liteMode ? 'Lite Mode: Aktif' : 'Animasi Latar: Aktif'}</span>
    </button>
  )
}

export default function App() {
  const [isLoading, setIsLoading] = useState(true)
  const [activeSection, setActiveSection] = useState('beranda')
  const simulator = useCommuteSimulator()

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsLoading(false)
    }, 280)
    return () => clearTimeout(timer)
  }, [])

  // Automatic Scroll-Spy via IntersectionObserver
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return undefined

    const visibilityMap = new Map()
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          visibilityMap.set(entry.target.id, {
            isIntersecting: entry.isIntersecting,
            ratio: entry.intersectionRatio,
            top: entry.boundingClientRect.top,
          })
        })

        let bestId = null
        let bestScore = -Infinity
        SECTION_IDS.forEach((id) => {
          const info = visibilityMap.get(id)
          if (info?.isIntersecting) {
            const score = info.ratio - Math.abs(info.top) * 0.0005
            if (score > bestScore) {
              bestScore = score
              bestId = id
            }
          }
        })

        if (bestId) {
          setActiveSection(bestId)
        }
      },
      {
        rootMargin: '-22% 0px -52% 0px',
        threshold: [0, 0.1, 0.25, 0.5],
      }
    )

    SECTION_IDS.forEach((id) => {
      const el = document.getElementById(id)
      if (el) observer.observe(el)
    })

    return () => observer.disconnect()
  }, [])

  const scrollToSection = useCallback((sectionId) => {
    const target = document.getElementById(sectionId)
    if (!target) return
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    setActiveSection(sectionId)
    target.scrollIntoView({
      behavior: reduced ? 'auto' : 'smooth',
      block: 'start',
    })
  }, [])

  return (
    <LiteModeProvider>
      <div className="min-h-screen w-full bg-[#0e1013] text-zinc-100 flex flex-col font-sans antialiased selection:bg-emerald-500/25 selection:text-emerald-200">
        <GlassyLoader
          isVisible={isLoading}
          message="Menyiapkan perencana rute..."
        />

        <Navbar activeSection={activeSection} onNavigate={scrollToSection} />
        <SideNavRail activeSection={activeSection} onNavigate={scrollToSection} />

        <main className="flex-1 w-full">
          {/* SECTION 01: BERANDA */}
          <section id="beranda" className="theme-beranda scroll-mt-14 relative overflow-x-clip">
            <Home
              onStart={() => scrollToSection('simulasi')}
              onNavigateMethodology={() => scrollToSection('metodologi')}
            />
          </section>

          <SectionRule />

          {/* SECTION 02: SIMULASI RUTE & PERBANDINGAN */}
          <section id="simulasi" className="theme-simulasi scroll-mt-14 relative py-12 sm:py-16 overflow-x-clip">
            <CorridorDriftBackdrop />

            <div className="relative z-10">
              <Simulator {...simulator} />
            </div>
          </section>

          <SectionRule />

          {/* SECTION 03: CARA KERJA & METODOLOGI (PROGRESSIVE DISCLOSURE) */}
          <section id="metodologi" className="theme-metodologi scroll-mt-14 relative py-12 sm:py-16 overflow-x-clip">
            <SignalLatticeBackdrop />

            <div className="relative z-10">
              <Methodology />
            </div>
          </section>
        </main>

        <footer className="w-full border-t border-white/10 bg-[#0e1013] py-8 px-4 sm:px-6">
          <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-zinc-500">
            <p className="text-zinc-400">
              SmartCommute &mdash; Perencana Perjalanan Multimoda
            </p>
            <div className="flex items-center gap-4">
              <LiteModeToggle />
              <p>&copy; 2026 SmartCommute</p>
            </div>
          </div>
        </footer>
      </div>
    </LiteModeProvider>
  )
}
