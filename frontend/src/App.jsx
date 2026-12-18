import { useCallback, useEffect, useState } from 'react'
import Navbar from './components/layout/Navbar'
import SideNavRail from './components/layout/SideNavRail'
import Home from './components/home/Home'
import Simulator from './components/simulator/Simulator'
import Methodology from './components/methodology/Methodology'
import GlassyLoader from './components/layout/GlassyLoader'
import LiteModeProvider from './components/three/LiteModeProvider'
import { useCommuteSimulator } from './hooks/UseCommuteSimulator'

const SECTION_IDS = ['beranda', 'simulasi', 'metodologi']

function SectionDivider({
  tag,
  glowClass = 'from-sky-400/60 via-emerald-400/60 to-teal-400/60',
  bridgeClass = 'from-[#020617] via-[#04141d] to-[#020617]',
  dotColor = 'bg-sky-400',
}) {
  return (
    <div
      aria-hidden="true"
      className={`relative py-6 overflow-hidden select-none bg-gradient-to-b ${bridgeClass}`}
    >
      <div className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 mx-auto w-[420px] h-16 bg-sky-500/10 blur-3xl rounded-full" />
      <div className="relative max-w-6xl mx-auto px-4 sm:px-6 flex items-center gap-4">
        <div className={`flex-1 h-px bg-gradient-to-r ${glowClass} opacity-80`} />
        <div className="flex items-center gap-2 px-3.5 py-1 rounded-full bg-slate-950/95 border border-slate-700/80 shadow-lg shadow-sky-500/10">
          <span className={`w-1.5 h-1.5 rounded-full ${dotColor} animate-pulse`} />
          <span className="text-[10px] font-mono tracking-widest uppercase text-slate-300">
            {tag}
          </span>
        </div>
        <div className={`flex-1 h-px bg-gradient-to-l ${glowClass} opacity-80`} />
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
    <LiteModeProvider>
      <div className="min-h-screen w-full bg-slate-950 text-slate-100 flex flex-col font-sans antialiased selection:bg-sky-500/30">
        <GlassyLoader
          isVisible={isLoading}
          message="Menyiapkan Kanvas SmartCommute..."
        />

        <Navbar onNavigate={scrollToSection} />
        <SideNavRail activeSection={activeSection} onNavigate={scrollToSection} />

        <main className="flex-1 w-full">
          {/* SECTION 01: BERANDA (Urban Night Theme) */}
          <section id="beranda" className="snap-section theme-beranda scroll-mt-16 relative">
            <Home
              onStart={() => scrollToSection('simulasi')}
              onNavigateMethodology={() => scrollToSection('metodologi')}
            />
          </section>

          <SectionDivider
            tag="01 → 02 • Command Center Simulasi & Trade-Off"
            glowClass="from-sky-400/60 via-emerald-400/60 to-teal-400/60"
            bridgeClass="from-[#020617] via-[#04171d] to-[#020617]"
            dotColor="bg-emerald-400"
          />

          {/* SECTION 02: SIMULASI RUTE & TRADE-OFF (Command Center Theme) */}
          <section id="simulasi" className="snap-section theme-simulasi scroll-mt-16 relative py-10 sm:py-14 overflow-x-clip">
            {/* GPU-friendly breathing ambient glows */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-10 right-0 w-[460px] h-[290px] bg-teal-500/12 blur-[120px] rounded-full animate-ambient-breath"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute bottom-10 -left-16 w-[440px] h-[270px] bg-sky-500/12 blur-[120px] rounded-full animate-ambient-breath-alt"
            />
            {/* Lightweight animated SVG route contour overlay */}
            <svg
              aria-hidden="true"
              viewBox="0 0 1200 420"
              preserveAspectRatio="none"
              className="pointer-events-none absolute inset-x-0 top-12 w-full h-[360px] opacity-35"
            >
              <path
                d="M -40 310 C 210 210, 420 350, 680 220 S 1020 110, 1240 165"
                fill="none"
                stroke="#34d399"
                strokeWidth="1.6"
                strokeDasharray="10 14"
                className="animate-route-flow"
              />
              <path
                d="M -40 150 C 250 100, 480 230, 760 150 S 1060 220, 1240 90"
                fill="none"
                stroke="#38bdf8"
                strokeWidth="1.4"
                strokeDasharray="8 16"
                className="animate-route-flow"
              />
            </svg>
            <div className="relative z-10">
              <Simulator {...simulator} />
            </div>
          </section>

          <SectionDivider
            tag="02 → 03 • AI Lab Metodologi & Evaluasi"
            glowClass="from-teal-400/60 via-indigo-400/65 to-violet-400/65"
            bridgeClass="from-[#04091a] via-[#0c0a26] to-[#04091a]"
            dotColor="bg-indigo-400"
          />

          {/* SECTION 03: METODOLOGI AI (AI Lab Theme) */}
          <section id="metodologi" className="snap-section theme-metodologi scroll-mt-16 relative py-10 sm:py-14 overflow-x-clip">
            {/* Slow drifting ambient glows */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-16 left-1/2 -translate-x-1/2 w-[580px] h-[310px] bg-indigo-500/14 blur-[135px] rounded-full animate-ambient-breath"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute bottom-12 right-6 w-[400px] h-[260px] bg-violet-500/12 blur-[130px] rounded-full animate-ambient-breath-alt"
            />
            {/* Lightweight animated SVG circuit pulse overlay */}
            <svg
              aria-hidden="true"
              viewBox="0 0 1200 360"
              preserveAspectRatio="none"
              className="pointer-events-none absolute inset-x-0 top-10 w-full h-[320px] opacity-35"
            >
              <path
                d="M 0 90 H 240 L 310 150 H 620 L 690 90 H 980 L 1040 140 H 1200"
                fill="none"
                stroke="#818cf8"
                strokeWidth="1.5"
                strokeDasharray="12 18"
                className="animate-circuit-flow"
              />
              <path
                d="M 0 260 H 190 L 260 200 H 540 L 610 260 H 910 L 970 210 H 1200"
                fill="none"
                stroke="#a855f7"
                strokeWidth="1.4"
                strokeDasharray="10 20"
                className="animate-circuit-flow"
              />
            </svg>
            <div className="relative z-10">
              <Methodology />
            </div>
          </section>
        </main>

        <footer className="w-full border-t border-slate-800/80 bg-slate-950/95 py-6 px-4 text-center">
          <p className="text-xs font-mono text-slate-300 tracking-wide">
            SmartCommute DSS &bull; OSRM &bull; Open-Meteo &bull; Random Forest &amp; Gradient Boosting
          </p>
          <p className="text-[11px] text-slate-500 mt-1">
            AI Multimodal Decision Support System &copy; 2026
          </p>
        </footer>
      </div>
    </LiteModeProvider>
  )
}
