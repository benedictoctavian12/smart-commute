import { useCallback, useEffect, useState } from 'react'
import Navbar from './components/layout/Navbar'
import Home from './components/home/Home'
import Simulator from './components/simulator/Simulator'
import Methodology from './components/methodology/Methodology'
import GlassyLoader from './components/layout/GlassyLoader'
import { useCommuteSimulator } from './hooks/UseCommuteSimulator'

const SECTION_IDS = ['beranda', 'simulasi', 'metodologi']

function SectionDivider({ tag, glowClass = 'from-sky-500/40 via-indigo-500/40 to-emerald-500/40' }) {
  return (
    <div aria-hidden="true" className="relative py-3 overflow-hidden select-none">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 flex items-center gap-4">
        <div className={`flex-1 h-px bg-gradient-to-r ${glowClass} opacity-60`} />
        <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-slate-950/90 border border-slate-800/90 shadow-lg">
          <span className="w-1.5 h-1.5 rounded-full bg-sky-400 animate-pulse" />
          <span className="text-[10px] font-mono tracking-widest uppercase text-slate-400">
            {tag}
          </span>
        </div>
        <div className={`flex-1 h-px bg-gradient-to-l ${glowClass} opacity-60`} />
      </div>
    </div>
  )
}

export default function App() {
  const [isLoading, setIsLoading] = useState(true)
  const [activeSection, setActiveSection] = useState('beranda')
  const simulator = useCommuteSimulator()

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsLoading(false)
    }, 400)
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
    <div className="min-h-screen w-full bg-slate-950 bg-ambient-grid text-slate-100 flex flex-col font-sans antialiased selection:bg-sky-500/30">
      <GlassyLoader
        isVisible={isLoading}
        message="Menyiapkan Kanvas 3D Smart Commute..."
      />

      <Navbar activeSection={activeSection} onNavigate={scrollToSection} />

      <main className="flex-1 w-full">
        {/* SECTION 01: BERANDA */}
        <section id="beranda" className="scroll-mt-24 md:scroll-mt-16 relative">
          <Home
            onStart={() => scrollToSection('simulasi')}
            onNavigateMethodology={() => scrollToSection('metodologi')}
          />
        </section>

        <SectionDivider tag="01 → 02 • Studio Simulasi & Trade-Off 3D" />

        {/* SECTION 02: SIMULASI RUTE & TRADE-OFF */}
        <section id="simulasi" className="scroll-mt-24 md:scroll-mt-16 relative py-8 sm:py-12">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-12 left-1/2 -translate-x-1/2 w-[620px] h-[240px] bg-sky-500/8 blur-[140px] rounded-full"
          />
          <Simulator {...simulator} />
        </section>

        <SectionDivider
          tag="02 → 03 • Hybrid AI Pipeline & Probabilitas"
          glowClass="from-emerald-500/40 via-indigo-500/40 to-sky-500/40"
        />

        {/* SECTION 03: METODOLOGI AI */}
        <section id="metodologi" className="scroll-mt-24 md:scroll-mt-16 relative py-8 sm:py-12">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-16 left-1/2 -translate-x-1/2 w-[620px] h-[240px] bg-indigo-500/8 blur-[140px] rounded-full"
          />
          <Methodology />
        </section>
      </main>

      <footer className="w-full border-t border-slate-900 bg-slate-950/90 py-6 text-center text-xs text-slate-500">
        Smart Commute Real-Time Engine &copy; 2026 &bull; Decision Support System Mobilitas Global
      </footer>
    </div>
  )
}
