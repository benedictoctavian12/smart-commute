import { useCallback, useEffect, useRef, useState } from 'react'
import Navbar from './components/layout/Navbar'
import SideNavRail from './components/layout/SideNavRail'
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

const SECTION_IDS = ['beranda', 'simulasi', 'metodologi']
const NAVBAR_OFFSET = 56

function prefersReducedMotion() {
  return (
    typeof window !== 'undefined' &&
    Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  )
}

function isInteractiveScrollTarget(target) {
  if (!target || typeof target.closest !== 'function') return false
  return Boolean(
    target.closest('.leaflet-container, input, textarea, select, [data-no-card-swap="true"]')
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

function AppShell() {
  const [isLoading, setIsLoading] = useState(true)
  const [activeSection, setActiveSection] = useState('beranda')
  const [swapState, setSwapState] = useState({ fromId: null, toId: null, direction: 'down' })
  const { liteMode } = useLiteMode()
  const simulator = useCommuteSimulator()

  const cardSurfaceRefs = useRef({})
  const swapTimerRef = useRef(null)
  const boundaryCooldownRef = useRef(0)
  const touchStartYRef = useRef(null)
  const touchTargetRef = useRef(null)
  const activeSectionRef = useRef('beranda')

  useEffect(() => {
    activeSectionRef.current = activeSection
  }, [activeSection])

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

  // Trigger Stacked Card-Swap Transition + Smooth Scroll
  const swapToSection = useCallback(
    (sectionId) => {
      const target = document.getElementById(sectionId)
      if (!target) return

      const reduced = prefersReducedMotion() || liteMode
      const prevId = activeSectionRef.current
      const prevIdx = SECTION_IDS.indexOf(prevId)
      const nextIdx = SECTION_IDS.indexOf(sectionId)
      const direction = nextIdx >= prevIdx ? 'down' : 'up'

      setActiveSection(sectionId)

      if (!reduced && prevId !== sectionId) {
        if (swapTimerRef.current) clearTimeout(swapTimerRef.current)
        setSwapState({ fromId: prevId, toId: sectionId, direction })
        swapTimerRef.current = setTimeout(() => {
          setSwapState({ fromId: null, toId: null, direction: 'down' })
        }, 620)
      }

      const targetTop = Math.max(
        0,
        target.getBoundingClientRect().top + window.scrollY - NAVBAR_OFFSET
      )
      window.scrollTo({
        top: targetTop,
        behavior: reduced ? 'auto' : 'smooth',
      })
    },
    [liteMode]
  )

  // Continuous 60 FPS GPU Stacked Card Depth on Scroll (Passive, Zero Re-renders, Leaflet-Safe)
  useEffect(() => {
    const clearDeckStyles = () => {
      SECTION_IDS.forEach((id) => {
        const surface = cardSurfaceRefs.current[id]
        if (!surface) return
        surface.style.transform = ''
        surface.style.opacity = ''
        surface.style.borderRadius = ''
      })
    }

    if (typeof window === 'undefined' || liteMode || prefersReducedMotion()) {
      clearDeckStyles()
      return undefined
    }

    let rafId = null
    const updateDeckDepth = () => {
      rafId = null
      const vh = window.innerHeight || 800

      // #beranda recedes as #simulasi rises into viewport; #simulasi recedes only as #metodologi rises
      for (let i = 0; i < SECTION_IDS.length - 1; i += 1) {
        const currId = SECTION_IDS[i]
        const nextId = SECTION_IDS[i + 1]
        const currSurface = cardSurfaceRefs.current[currId]
        const nextSection = document.getElementById(nextId)
        if (!currSurface || !nextSection) continue

        const nextTop = nextSection.getBoundingClientRect().top
        // Active overlap window: next section entering from bottom edge up to sticky navbar
        const rawProgress = (vh - nextTop) / (vh * 0.92)
        const progress = Math.max(0, Math.min(1, rawProgress))

        if (progress > 0.015) {
          const scale = 1 - progress * 0.04 // 1.0 -> 0.96
          const shiftY = -progress * 14 // subtle upward tuck
          const opacity = 1 - progress * 0.34 // 1.0 -> 0.66
          const radius = Math.round(progress * 26)
          currSurface.style.transform = `translate3d(0, ${shiftY.toFixed(1)}px, 0) scale(${scale.toFixed(4)})`
          currSurface.style.opacity = opacity.toFixed(3)
          currSurface.style.borderRadius = `${radius}px`
        } else {
          // Keep transform completely unset when active so Leaflet map coordinates stay 100% exact
          currSurface.style.transform = ''
          currSurface.style.opacity = ''
          currSurface.style.borderRadius = ''
        }
      }
    }

    const onScroll = () => {
      if (rafId === null) {
        rafId = window.requestAnimationFrame(updateDeckDepth)
      }
    }

    updateDeckDepth()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll, { passive: true })

    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      if (rafId !== null) window.cancelAnimationFrame(rafId)
      clearDeckStyles()
    }
  }, [liteMode])

  // Gentle Non-Locking Boundary Card-Swap Assist (Passive Wheel & Touch Only — Never Locks Scroll)
  useEffect(() => {
    if (typeof window === 'undefined' || liteMode || prefersReducedMotion()) return undefined

    const maybeTriggerBoundarySwap = (direction, eventTarget) => {
      if (isInteractiveScrollTarget(eventTarget)) return
      const now = Date.now()
      if (now - boundaryCooldownRef.current < 950) return

      const vh = window.innerHeight || 800
      const berandaEl = document.getElementById('beranda')
      const simulasiEl = document.getElementById('simulasi')
      const metodologiEl = document.getElementById('metodologi')
      if (!berandaEl || !simulasiEl || !metodologiEl) return

      const bRect = berandaEl.getBoundingClientRect()
      const sRect = simulasiEl.getBoundingClientRect()
      const mRect = metodologiEl.getBoundingClientRect()

      if (direction === 'down') {
        // Boundary: bottom of #beranda -> swap into #simulasi
        if (bRect.bottom <= vh + 24 && bRect.bottom >= vh * 0.42 && sRect.top > NAVBAR_OFFSET + 36) {
          boundaryCooldownRef.current = now
          swapToSection('simulasi')
          return
        }
        // Boundary: bottom of #simulasi -> swap into #metodologi
        if (sRect.bottom <= vh + 24 && sRect.bottom >= vh * 0.42 && mRect.top > NAVBAR_OFFSET + 36) {
          boundaryCooldownRef.current = now
          swapToSection('metodologi')
        }
      } else if (direction === 'up') {
        // Boundary: top of #metodologi -> swap back to #simulasi
        if (mRect.top >= NAVBAR_OFFSET - 18 && mRect.top <= NAVBAR_OFFSET + 84) {
          boundaryCooldownRef.current = now
          swapToSection('simulasi')
          return
        }
        // Boundary: top of #simulasi -> swap back to #beranda
        if (sRect.top >= NAVBAR_OFFSET - 18 && sRect.top <= NAVBAR_OFFSET + 84) {
          boundaryCooldownRef.current = now
          swapToSection('beranda')
        }
      }
    }

    const handleWheel = (e) => {
      if (Math.abs(e.deltaY) < 44) return
      maybeTriggerBoundarySwap(e.deltaY > 0 ? 'down' : 'up', e.target)
    }

    const handleTouchStart = (e) => {
      if (e.touches && e.touches.length === 1) {
        touchStartYRef.current = e.touches[0].clientY
        touchTargetRef.current = e.target
      }
    }

    const handleTouchEnd = (e) => {
      if (touchStartYRef.current === null || !e.changedTouches || e.changedTouches.length === 0) {
        return
      }
      const deltaY = touchStartYRef.current - e.changedTouches[0].clientY
      const target = touchTargetRef.current
      touchStartYRef.current = null
      touchTargetRef.current = null
      if (Math.abs(deltaY) < 58) return
      maybeTriggerBoundarySwap(deltaY > 0 ? 'down' : 'up', target)
    }

    window.addEventListener('wheel', handleWheel, { passive: true })
    window.addEventListener('touchstart', handleTouchStart, { passive: true })
    window.addEventListener('touchend', handleTouchEnd, { passive: true })

    return () => {
      window.removeEventListener('wheel', handleWheel)
      window.removeEventListener('touchstart', handleTouchStart)
      window.removeEventListener('touchend', handleTouchEnd)
    }
  }, [liteMode, swapToSection])

  const getSwapAttr = (id) => {
    if (swapState.toId === id) {
      return swapState.direction === 'down' ? 'entering-up' : 'entering-down'
    }
    if (swapState.fromId === id) return 'receding'
    return 'idle'
  }

  return (
    <div className="min-h-screen w-full bg-[#090b0e] text-zinc-100 flex flex-col font-sans antialiased selection:bg-emerald-500/25 selection:text-emerald-200">
      <GlassyLoader
        isVisible={isLoading}
        message="Menyiapkan perencana rute..."
      />

      <Navbar activeSection={activeSection} onNavigate={swapToSection} />
      <SideNavRail activeSection={activeSection} onNavigate={swapToSection} />

      <main className="flex-1 w-full relative">
        {/* SECTION 01: BERANDA (Card 01) */}
        <section
          id="beranda"
          className="deck-section scroll-mt-14 relative z-10 overflow-x-clip"
        >
          <div
            ref={(el) => {
              cardSurfaceRefs.current.beranda = el
            }}
            data-swap={getSwapAttr('beranda')}
            className="section-card-deck theme-beranda relative w-full overflow-x-clip"
          >
            <Home
              onStart={() => swapToSection('simulasi')}
              onNavigateMethodology={() => swapToSection('metodologi')}
            />
          </div>
        </section>

        {/* SECTION 02: SIMULASI RUTE & PERBANDINGAN (Card 02 — Stacked Overlap, No Rigid Divider) */}
        <section
          id="simulasi"
          className="deck-section scroll-mt-14 relative z-20 -mt-3 sm:-mt-5 overflow-x-clip"
        >
          <div
            ref={(el) => {
              cardSurfaceRefs.current.simulasi = el
            }}
            data-swap={getSwapAttr('simulasi')}
            className="section-card-deck section-card-stacked theme-simulasi relative w-full py-12 sm:py-16 overflow-x-clip"
          >
            <CorridorDriftBackdrop />

            <div className="relative z-10">
              <Simulator {...simulator} />
            </div>
          </div>
        </section>

        {/* SECTION 03: CARA KERJA & METODOLOGI (Card 03 — Stacked Overlap, No Rigid Divider) */}
        <section
          id="metodologi"
          className="deck-section scroll-mt-14 relative z-30 -mt-3 sm:-mt-5 overflow-x-clip"
        >
          <div
            ref={(el) => {
              cardSurfaceRefs.current.metodologi = el
            }}
            data-swap={getSwapAttr('metodologi')}
            className="section-card-deck section-card-stacked theme-metodologi relative w-full py-12 sm:py-16 overflow-x-clip"
          >
            <SignalLatticeBackdrop />

            <div className="relative z-10">
              <Methodology />
            </div>
          </div>
        </section>
      </main>

      <footer className="relative z-40 w-full bg-[#0b0d10] py-8 px-4 sm:px-6 shadow-[0_-12px_36px_rgba(0,0,0,0.45)]">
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
  )
}

export default function App() {
  return (
    <LiteModeProvider>
      <AppShell />
    </LiteModeProvider>
  )
}
