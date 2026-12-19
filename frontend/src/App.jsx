import { useCallback, useEffect, useState } from 'react'
import { ArrowRight, ArrowUp, Compass } from 'lucide-react'
import Navbar from './components/layout/Navbar'
import SideNavRail from './components/layout/SideNavRail'
import TripNotesDrawer from './components/layout/TripNotesDrawer'
import SectionHeader from './components/layout/SectionHeader'
import {
  CorridorDriftBackdrop,
  GlobalAmbientBackground,
  SubtleTransitBackdrop,
} from './components/layout/SectionBackdrops'
import Home from './components/home/Home'
import Simulator from './components/simulator/Simulator'
import AnalysisRevealStage from './components/simulator/AnalysisRevealStage'
import TelemetryBanner from './components/simulator/TelemetryBanner'
import ResultsGrid from './components/simulator/ResultsGrid'
import Methodology from './components/methodology/Methodology'
import GlassyLoader from './components/layout/GlassyLoader'
import LiteModeProvider from './components/three/LiteModeProvider'
import ScrollReveal from './components/three/ScrollReveal'
import { useLiteMode } from './components/three/use3DPerformance'
import { useCommuteSimulator } from './hooks/UseCommuteSimulator'
import { useTripNotes } from './hooks/useTripNotes'

const SECTION_IDS = ['beranda', 'simulasi', 'hasil', 'evaluasi', 'markov', 'hmm']

function prefersReducedMotion() {
  return (
    typeof window !== 'undefined' &&
    Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  )
}

function LiteModeToggle() {
  const { liteMode, toggleLiteMode } = useLiteMode()
  return (
    <button
      type="button"
      onClick={toggleLiteMode}
      aria-pressed={liteMode}
      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-white/10 bg-[#13161b] hover:bg-[#181c22] text-[11px] text-zinc-400 hover:text-zinc-200 transition-colors cursor-pointer"
      title="Aktifkan Lite Mode untuk menonaktifkan animasi scroll dan latar"
    >
      <span
        className={`w-1.5 h-1.5 rounded-full ${
          liteMode ? 'bg-zinc-500' : 'bg-emerald-400 animate-live-breath'
        }`}
      />
      <span>{liteMode ? 'Lite Mode: Aktif' : 'Animasi: Aktif'}</span>
    </button>
  )
}

function AppShell() {
  const [isLoading, setIsLoading] = useState(true)
  const [activeSection, setActiveSection] = useState('beranda')
  const [navProgress, setNavProgress] = useState(0)
  const [isNotesOpen, setIsNotesOpen] = useState(false)
  const { liteMode } = useLiteMode()
  const simulator = useCommuteSimulator()
  const { notes, notesCount, addNote, updateNoteDate, removeNote } = useTripNotes()

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsLoading(false)
    }, 260)
    return () => clearTimeout(timer)
  }, [])

  // Smooth-scroll anchor navigation
  const scrollToSection = useCallback(
    (targetId) => {
      if (!SECTION_IDS.includes(targetId)) return
      const el = document.getElementById(targetId)
      if (!el) return
      setActiveSection(targetId)
      el.scrollIntoView({
        behavior: prefersReducedMotion() || liteMode ? 'auto' : 'smooth',
        block: 'start',
      })
    },
    [liteMode]
  )

  // Passive scrollspy + 2px top progress bar
  useEffect(() => {
    if (typeof window === 'undefined') return undefined

    let rafId = null
    const updateScrollState = () => {
      rafId = null
      const scrollTop = window.scrollY || document.documentElement.scrollTop || 0
      const docHeight = document.documentElement.scrollHeight - window.innerHeight
      const pct = docHeight > 0 ? Math.min(100, Math.max(0, (scrollTop / docHeight) * 100)) : 0
      setNavProgress(pct)

      if (docHeight > 0 && scrollTop >= docHeight - 48) {
        setActiveSection(SECTION_IDS[SECTION_IDS.length - 1])
        return
      }

      const anchorOffset = Math.min(window.innerHeight * 0.38, 300)
      let current = SECTION_IDS[0]
      for (const id of SECTION_IDS) {
        const el = document.getElementById(id)
        if (!el) continue
        const rect = el.getBoundingClientRect()
        if (rect.top <= anchorOffset) {
          current = id
        }
      }
      setActiveSection(current)
    }

    const onScroll = () => {
      if (rafId === null) {
        rafId = window.requestAnimationFrame(updateScrollState)
      }
    }

    updateScrollState()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      if (rafId !== null) window.cancelAnimationFrame(rafId)
    }
  }, [])

  const { pendingScrollToken, consumePendingScroll, revealPhase } = simulator

  // Auto-scroll to #hasil when fresh analysis completes or radar expands
  useEffect(() => {
    if (revealPhase !== 'expanding') return undefined
    if (prefersReducedMotion() || liteMode) return undefined
    const rafId = window.requestAnimationFrame(() => {
      scrollToSection('hasil')
    })
    return () => window.cancelAnimationFrame(rafId)
  }, [revealPhase, liteMode, scrollToSection])

  useEffect(() => {
    if (!pendingScrollToken) return undefined
    const rafId = window.requestAnimationFrame(() => {
      consumePendingScroll?.()
      scrollToSection('hasil')
    })
    return () => window.cancelAnimationFrame(rafId)
  }, [pendingScrollToken, consumePendingScroll, scrollToSection])

  const handleShowNoteOnMap = useCallback(
    (note) => {
      setIsNotesOpen(false)
      scrollToSection('simulasi')
      simulator.handleLoadTripNote(note)
    },
    [scrollToSection, simulator]
  )

  const showRevealAnimation =
    simulator.revealPhase === 'loading' || simulator.revealPhase === 'expanding'
  const hasAnalysisResults =
    Boolean(simulator.summary) &&
    Array.isArray(simulator.results) &&
    simulator.results.length > 0

  return (
    <div className="relative min-h-screen w-full overflow-x-clip text-zinc-100 font-sans antialiased selection:bg-emerald-500/25 selection:text-emerald-200">
      {/* Single Seamless Global Fixed Background with Cross-Fading Section Moods */}
      <GlobalAmbientBackground activeSection={activeSection} />

      <GlassyLoader
        isVisible={isLoading}
        message="Menyiapkan perencana rute..."
      />

      {/* Persistent Fixed Editorial Navbar + 2px Scroll Progress Bar */}
      <Navbar
        activeSection={activeSection}
        onNavigate={scrollToSection}
        progressPct={navProgress}
        notesCount={notesCount}
        isNotesOpen={isNotesOpen}
        onToggleNotes={() => setIsNotesOpen((prev) => !prev)}
      />

      {/* Slide-Over Trip Notes Drawer (Preserved + Planned Date) */}
      <TripNotesDrawer
        isOpen={isNotesOpen}
        onClose={() => setIsNotesOpen(false)}
        notes={notes}
        onShowOnMap={handleShowNoteOnMap}
        onUpdateNoteDate={updateNoteDate}
        onDeleteNote={removeNote}
        onGoToSimulator={() => scrollToSection('simulasi')}
      />

      {/* Middle-Right Section Progress Rail (Hidden on Narrow Mobile) */}
      <SideNavRail activeSection={activeSection} onNavigate={scrollToSection} />

      {/* Seamless Long-Scroll Storytelling Main Document */}
      <main className="relative z-10 pt-14 w-full md:snap-y md:snap-proximity">
        {/* 01. #beranda — Hero Ringkas + Scroll Guidance */}
        <section
          id="beranda"
          className="story-section snap-start scroll-mt-16 min-h-[92vh] py-24 md:py-32 flex flex-col justify-between overflow-x-clip"
        >
          <Home
            onStart={() => scrollToSection('simulasi')}
            onNavigateEvaluasi={() => scrollToSection('evaluasi')}
          />
        </section>

        {/* 02. #simulasi — Cockpit Peta & Input (UTUH, tanpa opacity-0 reset pada peta) */}
        <section
          id="simulasi"
          className="story-section snap-start scroll-mt-16 min-h-[92vh] py-24 md:py-32 flex flex-col justify-center overflow-x-clip"
        >
          <CorridorDriftBackdrop />
          <div className="relative z-10 w-full">
            <Simulator
              {...simulator}
              onNavigateEvaluasi={() => scrollToSection('evaluasi')}
            />
          </div>
        </section>

        {/* 03. #hasil — Hasil Analisis & Rekomendasi (3D Perspective Card Rise) */}
        <section
          id="hasil"
          className="story-section snap-start scroll-mt-16 min-h-[92vh] py-24 md:py-32 flex flex-col justify-center overflow-x-clip"
        >
          <SubtleTransitBackdrop tone="emerald" />

          <div className="relative z-10 w-full max-w-6xl mx-auto px-4 sm:px-6 space-y-6">
            <ScrollReveal variant="rise">
              <SectionHeader
                chapter="03"
                kicker="Hasil Analisis"
                title="Rekomendasi Moda"
                subtitle="Perbandingan KRL, Motor, dan Mobil berdasarkan durasi, cuaca, risiko telat, serta nota perjalanan."
                tone="emerald"
              />
            </ScrollReveal>

            {showRevealAnimation ? (
              <AnalysisRevealStage
                phase={simulator.revealPhase}
                summary={simulator.summary}
              />
            ) : hasAnalysisResults ? (
              <div
                className={`space-y-6 ${
                  simulator.revealPhase === 'revealed' ? 'analysis-results-enter' : ''
                }`}
              >
                <TelemetryBanner
                  summary={simulator.summary}
                  plannedDate={simulator.plannedDate}
                />
                <ResultsGrid
                  results={simulator.results}
                  summary={simulator.summary}
                  selectedRouteId={simulator.selectedRouteId}
                  originText={simulator.originText}
                  destText={simulator.destText}
                  originCoords={simulator.originCoords}
                  destCoords={simulator.destCoords}
                  plannedDate={simulator.plannedDate}
                  departureTime={simulator.departureTime}
                  dayType={simulator.dayType}
                  driverSkill={simulator.driverSkill}
                  onSaveNote={addNote}
                  onOpenNotes={() => setIsNotesOpen(true)}
                />
              </div>
            ) : (
              <ScrollReveal variant="card-3d" delay={60}>
                <div className="rounded-xl bg-[#13161b]/90 border border-dashed border-white/15 px-6 py-12 sm:py-16 text-center flex flex-col items-center justify-center gap-4">
                  <div className="w-11 h-11 rounded-xl bg-emerald-500/10 border border-emerald-500/25 flex items-center justify-center text-emerald-400">
                    <Compass className="w-5 h-5" />
                  </div>
                  <div className="space-y-1.5 max-w-md">
                    <h3 className="text-base sm:text-lg font-semibold text-zinc-100">
                      Siap membandingkan KRL, Motor, dan Mobil
                    </h3>
                    <p className="text-xs sm:text-sm text-zinc-400">
                      Jalankan analisis untuk melihat waktu tempuh, cuaca, risiko telat, dan menyimpan nota perjalanan.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={simulator.handleAnalyze}
                      disabled={simulator.loading}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-[#0e1013] text-xs sm:text-sm font-semibold transition-colors cursor-pointer disabled:opacity-50"
                    >
                      <span>{simulator.loading ? 'Menghitung...' : 'Analisis Rute Sekarang'}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => scrollToSection('simulasi')}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0e1013] hover:bg-white/[0.05] border border-white/10 text-zinc-300 text-xs sm:text-sm font-medium transition-colors cursor-pointer"
                    >
                      <span>Ubah Rute di Peta</span>
                    </button>
                  </div>
                </div>
              </ScrollReveal>
            )}
          </div>
        </section>

        {/* 04 #evaluasi, 05 #markov, 06 #hmm — Dedicated One-Topic Storytelling Sections */}
        <Methodology />
      </main>

      {/* Minimalist Persistent Footer */}
      <footer className="relative z-10 w-full border-t border-white/[0.06] bg-[#0b0d11]/70 backdrop-blur-sm py-8 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-zinc-500">
          <p className="text-zinc-400">
            SmartCommute &mdash; Perencana Perjalanan Multimoda
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => scrollToSection('simulasi')}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-white/10 bg-[#13161b] hover:bg-[#181c22] text-[11px] font-medium text-zinc-300 transition-colors cursor-pointer"
            >
              <ArrowUp className="w-3 h-3" />
              <span>Kembali ke Simulasi</span>
            </button>
            <LiteModeToggle />
            <p className="hidden md:inline">&copy; 2026 SmartCommute</p>
          </div>
        </div>
      </footer>
    </div>
  )
}

export default function App() {
  return (
    <LiteModeProvider>
      <AppShell />
    </LiteModeProvider>
  )
}
