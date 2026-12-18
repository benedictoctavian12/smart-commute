import { useCallback, useEffect, useRef, useState } from 'react'
import { ArrowDown, ArrowUp } from 'lucide-react'
import Navbar from './components/layout/Navbar'
import SideNavRail from './components/layout/SideNavRail'
import TripNotesDrawer from './components/layout/TripNotesDrawer'
import {
  CorridorDriftBackdrop,
  SignalLatticeBackdrop,
} from './components/layout/SectionBackdrops'
import Home from './components/home/Home'
import Simulator from './components/simulator/Simulator'
import Methodology from './components/methodology/Methodology'
import GlassyLoader from './components/layout/GlassyLoader'
import LiteModeProvider from './components/three/LiteModeProvider'
import { useLiteMode } from './components/three/use3DPerformance'
import { useCommuteSimulator } from './hooks/UseCommuteSimulator'
import { useTripNotes } from './hooks/useTripNotes'

const PAGE_IDS = ['beranda', 'simulasi', 'metodologi']
const SWAP_DURATION_MS = 540
const SWAP_COOLDOWN_MS = 720
const EDGE_SETTLE_MS = 220

function prefersReducedMotion() {
  return (
    typeof window !== 'undefined' &&
    Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  )
}

function isProtectedScrollTarget(target) {
  if (!target || typeof target.closest !== 'function') return false
  return Boolean(
    target.closest(
      '.leaflet-container, input, textarea, select, [contenteditable="true"], [data-no-card-swap="true"]'
    )
  )
}

function isEditableElement(el) {
  if (!el) return false
  const tag = el.tagName?.toLowerCase()
  if (tag === 'input' || tag === 'textarea' || tag === 'select') return true
  if (el.isContentEditable) return true
  return Boolean(el.closest && el.closest('.leaflet-container'))
}

function LiteModeToggle() {
  const { liteMode, toggleLiteMode } = useLiteMode()
  return (
    <button
      type="button"
      onClick={toggleLiteMode}
      aria-pressed={liteMode}
      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-white/10 bg-[#13161b] hover:bg-[#181c22] text-[11px] text-zinc-400 hover:text-zinc-200 transition-colors cursor-pointer"
      title="Aktifkan Lite Mode untuk menonaktifkan animasi latar dan transisi kartu"
    >
      <span
        className={`w-1.5 h-1.5 rounded-full ${
          liteMode ? 'bg-zinc-500' : 'bg-emerald-400 animate-live-breath'
        }`}
      />
      <span>{liteMode ? 'Lite Mode: Aktif' : 'Animasi 3D/Latar: Aktif'}</span>
    </button>
  )
}

function PageCardFooter({ pageId, onNavigate }) {
  return (
    <footer className="mt-auto w-full border-t border-white/[0.08] bg-[#0b0d10]/85 py-6 px-4 sm:px-6 relative z-10">
      <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-zinc-500">
        <div className="flex items-center gap-3">
          <p className="text-zinc-400">
            SmartCommute &mdash; Perencana Perjalanan Multimoda
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3">
          {pageId === 'beranda' && (
            <button
              type="button"
              onClick={() => onNavigate('simulasi')}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-emerald-500/25 bg-emerald-500/[0.08] hover:bg-emerald-500/15 text-[11px] font-medium text-emerald-300 transition-colors cursor-pointer"
            >
              <span>Lanjut ke Simulasi</span>
              <ArrowDown className="w-3 h-3" />
            </button>
          )}
          {pageId === 'simulasi' && (
            <button
              type="button"
              onClick={() => onNavigate('metodologi')}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-emerald-500/25 bg-emerald-500/[0.08] hover:bg-emerald-500/15 text-[11px] font-medium text-emerald-300 transition-colors cursor-pointer"
            >
              <span>Lihat Cara Kerja &amp; Evaluasi</span>
              <ArrowDown className="w-3 h-3" />
            </button>
          )}
          {pageId === 'metodologi' && (
            <button
              type="button"
              onClick={() => onNavigate('simulasi')}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-white/10 bg-[#13161b] hover:bg-[#181c22] text-[11px] font-medium text-zinc-300 transition-colors cursor-pointer"
            >
              <ArrowUp className="w-3 h-3" />
              <span>Kembali ke Simulasi</span>
            </button>
          )}
          <LiteModeToggle />
          <p className="hidden md:inline">&copy; 2026 SmartCommute</p>
        </div>
      </div>
    </footer>
  )
}

function AppShell() {
  const [isLoading, setIsLoading] = useState(true)
  const [activePage, setActivePage] = useState('beranda')
  const [leavingPage, setLeavingPage] = useState(null)
  const [direction, setDirection] = useState(1) // 1 = forward, -1 = backward
  const [navProgress, setNavProgress] = useState(33.33)
  const [isNotesOpen, setIsNotesOpen] = useState(false)
  const { liteMode } = useLiteMode()
  const simulator = useCommuteSimulator()
  const { notes, notesCount, addNote, removeNote } = useTripNotes()

  const activeScrollerRef = useRef(null)
  const swapTimerRef = useRef(null)
  const lastSwapAtRef = useRef(0)
  const edgeStateRef = useRef({
    atTop: true,
    atBottom: true,
    topReachedAt: 0,
    bottomReachedAt: 0,
  })
  const touchMetaRef = useRef({
    startY: null,
    target: null,
    wasAtTop: false,
    wasAtBottom: false,
  })

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsLoading(false)
    }, 280)
    return () => clearTimeout(timer)
  }, [])

  useEffect(() => {
    return () => {
      if (swapTimerRef.current) clearTimeout(swapTimerRef.current)
    }
  }, [])

  // Helper: compute navbar progress combining current page step + internal scroll fraction
  const syncProgress = useCallback((pageId, scrollerEl) => {
    const idx = Math.max(0, PAGE_IDS.indexOf(pageId))
    const base = (idx / PAGE_IDS.length) * 100
    const slice = 100 / PAGE_IDS.length
    let internalFrac = 0
    if (scrollerEl) {
      const maxScroll = Math.max(0, scrollerEl.scrollHeight - scrollerEl.clientHeight)
      internalFrac = maxScroll > 4 ? Math.min(1, Math.max(0, scrollerEl.scrollTop / maxScroll)) : 1
    }
    const pct = Math.min(100, Math.max(12, base + slice * Math.max(0.25, internalFrac)))
    setNavProgress(pct)
  }, [])

  // Core Card-Swap Navigation Controller
  const navigateToPage = useCallback(
    (targetPage) => {
      if (!PAGE_IDS.includes(targetPage) || targetPage === activePage) return

      const prevIdx = PAGE_IDS.indexOf(activePage)
      const nextIdx = PAGE_IDS.indexOf(targetPage)
      const nextDir = nextIdx > prevIdx ? 1 : -1

      lastSwapAtRef.current = Date.now()
      const reduced = prefersReducedMotion() || liteMode

      if (swapTimerRef.current) {
        clearTimeout(swapTimerRef.current)
        swapTimerRef.current = null
      }

      setDirection(nextDir)

      if (reduced) {
        setLeavingPage(null)
        setActivePage(targetPage)
        return
      }

      setLeavingPage(activePage)
      setActivePage(targetPage)

      swapTimerRef.current = setTimeout(() => {
        setLeavingPage(null)
        swapTimerRef.current = null
        // Notify Leaflet / layout observers once transform settles to none
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new Event('resize'))
        }
      }, SWAP_DURATION_MS)
    },
    [activePage, liteMode]
  )

  const stepPage = useCallback(
    (delta) => {
      const idx = PAGE_IDS.indexOf(activePage)
      const nextIdx = idx + delta
      if (nextIdx < 0 || nextIdx >= PAGE_IDS.length) return
      navigateToPage(PAGE_IDS[nextIdx])
    },
    [activePage, navigateToPage]
  )

  // Reset internal scroll to top: 0 whenever activePage changes & track edge states
  useEffect(() => {
    const scroller = activeScrollerRef.current
    if (!scroller) return undefined

    scroller.scrollTop = 0
    const now = Date.now()
    const maxScroll = Math.max(0, scroller.scrollHeight - scroller.clientHeight)
    edgeStateRef.current = {
      atTop: true,
      atBottom: maxScroll <= 40,
      topReachedAt: now,
      bottomReachedAt: maxScroll <= 40 ? 0 : now,
    }
    syncProgress(activePage, scroller)

    let rafId = null
    const handleInternalScroll = () => {
      if (rafId !== null) return
      rafId = window.requestAnimationFrame(() => {
        rafId = null
        const el = activeScrollerRef.current
        if (!el) return
        const max = Math.max(0, el.scrollHeight - el.clientHeight)
        const nowAtTop = el.scrollTop <= 2
        const nowAtBottom = max <= 4 || el.scrollTop >= max - 3
        const ts = Date.now()

        if (nowAtTop && !edgeStateRef.current.atTop) {
          edgeStateRef.current.topReachedAt = ts
        }
        if (nowAtBottom && !edgeStateRef.current.atBottom) {
          edgeStateRef.current.bottomReachedAt = ts
        }
        edgeStateRef.current.atTop = nowAtTop
        edgeStateRef.current.atBottom = nowAtBottom

        syncProgress(activePage, el)
      })
    }

    scroller.addEventListener('scroll', handleInternalScroll, { passive: true })
    return () => {
      scroller.removeEventListener('scroll', handleInternalScroll)
      if (rafId !== null) window.cancelAnimationFrame(rafId)
    }
  }, [activePage, syncProgress])

  // Trigger Leaflet resize when settling on simulasi even under reduced/lite mode
  useEffect(() => {
    if (activePage !== 'simulasi' || leavingPage !== null) return undefined
    const rafId = window.requestAnimationFrame(() => {
      window.dispatchEvent(new Event('resize'))
    })
    return () => window.cancelAnimationFrame(rafId)
  }, [activePage, leavingPage])

  // Wheel & Touch Boundary Swap + Keyboard Navigation (Protects Leaflet Map & Form Inputs)
  useEffect(() => {
    if (typeof window === 'undefined') return undefined

    const canSwapNow = () => {
      if (isNotesOpen) return false
      if (leavingPage !== null) return false
      return Date.now() - lastSwapAtRef.current >= SWAP_COOLDOWN_MS
    }

    const handleWheel = (e) => {
      if (isProtectedScrollTarget(e.target)) return
      if (!canSwapNow()) return
      if (Math.abs(e.deltaY) < 26) return

      const scroller = activeScrollerRef.current
      if (!scroller) return

      const maxScroll = Math.max(0, scroller.scrollHeight - scroller.clientHeight)
      const fitsOneScreen = maxScroll <= 44
      const atTop = scroller.scrollTop <= 2
      const atBottom = fitsOneScreen || scroller.scrollTop >= maxScroll - 3
      const now = Date.now()

      if (e.deltaY > 0) {
        // On beranda (fits 1 screen): immediate swap down
        if (activePage === 'beranda' && fitsOneScreen) {
          stepPage(1)
          return
        }
        // On tall pages (simulasi/metodologi): swap only when already settled at bottom
        if (atBottom && now - edgeStateRef.current.bottomReachedAt >= EDGE_SETTLE_MS) {
          stepPage(1)
        }
      } else if (e.deltaY < 0) {
        if (atTop && now - edgeStateRef.current.topReachedAt >= EDGE_SETTLE_MS) {
          stepPage(-1)
        }
      }
    }

    const handleTouchStart = (e) => {
      if (!e.touches || e.touches.length !== 1) return
      const scroller = activeScrollerRef.current
      if (!scroller) return
      const maxScroll = Math.max(0, scroller.scrollHeight - scroller.clientHeight)
      touchMetaRef.current = {
        startY: e.touches[0].clientY,
        target: e.target,
        wasAtTop: scroller.scrollTop <= 2,
        wasAtBottom: maxScroll <= 44 || scroller.scrollTop >= maxScroll - 3,
      }
    }

    const handleTouchEnd = (e) => {
      const meta = touchMetaRef.current
      touchMetaRef.current = {
        startY: null,
        target: null,
        wasAtTop: false,
        wasAtBottom: false,
      }
      if (meta.startY === null || !e.changedTouches || e.changedTouches.length === 0) return
      if (isProtectedScrollTarget(meta.target)) return
      if (!canSwapNow()) return

      const deltaY = meta.startY - e.changedTouches[0].clientY
      if (Math.abs(deltaY) < 52) return

      const scroller = activeScrollerRef.current
      if (!scroller) return
      const maxScroll = Math.max(0, scroller.scrollHeight - scroller.clientHeight)
      const atTop = scroller.scrollTop <= 2
      const atBottom = maxScroll <= 44 || scroller.scrollTop >= maxScroll - 3

      if (deltaY > 0 && meta.wasAtBottom && atBottom) {
        stepPage(1)
      } else if (deltaY < 0 && meta.wasAtTop && atTop) {
        stepPage(-1)
      }
    }

    const handleKeyDown = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return
      if (isEditableElement(document.activeElement)) return
      if (!canSwapNow()) return

      const scroller = activeScrollerRef.current
      if (!scroller) return
      const maxScroll = Math.max(0, scroller.scrollHeight - scroller.clientHeight)
      const fitsOneScreen = maxScroll <= 44
      const atTop = scroller.scrollTop <= 2
      const atBottom = fitsOneScreen || scroller.scrollTop >= maxScroll - 3

      if (e.key === 'PageDown' || e.key === 'ArrowDown') {
        if (atBottom) {
          e.preventDefault()
          stepPage(1)
        }
      } else if (e.key === 'PageUp' || e.key === 'ArrowUp') {
        if (atTop) {
          e.preventDefault()
          stepPage(-1)
        }
      }
    }

    window.addEventListener('wheel', handleWheel, { passive: true })
    window.addEventListener('touchstart', handleTouchStart, { passive: true })
    window.addEventListener('touchend', handleTouchEnd, { passive: true })
    window.addEventListener('keydown', handleKeyDown)

    return () => {
      window.removeEventListener('wheel', handleWheel)
      window.removeEventListener('touchstart', handleTouchStart)
      window.removeEventListener('touchend', handleTouchEnd)
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [activePage, leavingPage, stepPage, isNotesOpen])

  const handleShowNoteOnMap = useCallback(
    (note) => {
      setIsNotesOpen(false)
      if (activePage !== 'simulasi') {
        navigateToPage('simulasi')
      } else if (activeScrollerRef.current) {
        activeScrollerRef.current.scrollTo({
          top: 0,
          behavior: prefersReducedMotion() || liteMode ? 'auto' : 'smooth',
        })
      }
      simulator.handleLoadTripNote(note)
    },
    [activePage, liteMode, navigateToPage, simulator]
  )

  const renderPageBody = (pageId) => {
    if (pageId === 'beranda') {
      return (
        <div className="theme-beranda relative flex-1 flex flex-col overflow-x-clip">
          <div className="flex-1 flex flex-col justify-start">
            <Home
              onStart={() => navigateToPage('simulasi')}
              onNavigateMethodology={() => navigateToPage('metodologi')}
            />
          </div>
          <PageCardFooter pageId="beranda" onNavigate={navigateToPage} />
        </div>
      )
    }

    if (pageId === 'simulasi') {
      return (
        <div className="theme-simulasi relative flex-1 flex flex-col overflow-x-clip">
          <CorridorDriftBackdrop />
          <div className="relative z-10 flex-1 pt-6 pb-12 sm:pt-8 sm:pb-14">
            <Simulator
              {...simulator}
              onSaveNote={addNote}
              onOpenNotes={() => setIsNotesOpen(true)}
            />
          </div>
          <PageCardFooter pageId="simulasi" onNavigate={navigateToPage} />
        </div>
      )
    }

    return (
      <div className="theme-metodologi relative flex-1 flex flex-col overflow-x-clip">
        <SignalLatticeBackdrop />
        <div className="relative z-10 flex-1 pt-6 pb-12 sm:pt-8 sm:pb-14">
          <Methodology />
        </div>
        <PageCardFooter pageId="metodologi" onNavigate={navigateToPage} />
      </div>
    )
  }

  const isSwapping = leavingPage !== null
  const visiblePages = leavingPage && leavingPage !== activePage
    ? [leavingPage, activePage]
    : [activePage]

  return (
    <div className="fixed inset-0 w-full h-full overflow-hidden bg-[#090b0e] text-zinc-100 font-sans antialiased selection:bg-emerald-500/25 selection:text-emerald-200">
      <GlassyLoader
        isVisible={isLoading}
        message="Menyiapkan perencana rute..."
      />

      {/* Persistent Fixed Editorial Navbar */}
      <Navbar
        activeSection={activePage}
        onNavigate={navigateToPage}
        progressPct={navProgress}
        notesCount={notesCount}
        isNotesOpen={isNotesOpen}
        onToggleNotes={() => setIsNotesOpen((prev) => !prev)}
      />

      {/* Slide-Over Trip Notes Drawer */}
      <TripNotesDrawer
        isOpen={isNotesOpen}
        onClose={() => setIsNotesOpen(false)}
        notes={notes}
        onShowOnMap={handleShowNoteOnMap}
        onDeleteNote={removeNote}
        onGoToSimulator={() => navigateToPage('simulasi')}
      />

      {/* Persistent Middle-Right Card-Swap Rail */}
      <SideNavRail activeSection={activePage} onNavigate={navigateToPage} />

      {/* Full-Viewport Single-Active Card-Swap Stage */}
      <main className="card-swap-stage fixed inset-0 w-full h-full overflow-hidden bg-[#090b0e]">
        {visiblePages.map((pageId) => {
          const isLeaving = pageId === leavingPage
          const role = isLeaving ? 'leaving' : isSwapping ? 'entering' : 'settled'

          return (
            <section
              key={pageId}
              id={isLeaving ? undefined : pageId}
              ref={isLeaving ? undefined : activeScrollerRef}
              aria-hidden={isLeaving ? 'true' : undefined}
              data-card-scroller={isLeaving ? undefined : 'true'}
              data-deck-role={role}
              data-deck-dir={direction}
              className={`page-deck-card ${
                isLeaving ? 'pointer-events-none z-20' : 'z-30'
              }`}
            >
              <div className="min-h-full pt-14 flex flex-col">
                {renderPageBody(pageId)}
              </div>
            </section>
          )
        })}
      </main>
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
