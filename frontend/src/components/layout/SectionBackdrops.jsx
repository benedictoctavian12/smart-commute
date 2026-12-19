import { useEffect, useRef, useState } from 'react'
import { useLiteMode } from '../three/use3DPerformance'

function useMotionEnabled() {
  const { liteMode } = useLiteMode()
  const [reducedMotion, setReducedMotion] = useState(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches
  })

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const onChange = (e) => setReducedMotion(e.matches)
    if (mq.addEventListener) {
      mq.addEventListener('change', onChange)
      return () => mq.removeEventListener('change', onChange)
    }
    mq.addListener(onChange)
    return () => mq.removeListener(onChange)
  }, [])

  return !liteMode && !reducedMotion
}

function useSectionInView(containerRef, enabled = true) {
  const [inView, setInView] = useState(!enabled)

  useEffect(() => {
    if (!enabled) return undefined
    const el = containerRef.current
    if (!el || typeof IntersectionObserver === 'undefined') return undefined

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0]
        if (entry) setInView(entry.isIntersecting)
      },
      { threshold: 0.08, rootMargin: '0px 0px -40px 0px' }
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [containerRef, enabled])

  return !enabled || inView
}

/**
 * Lightweight scroll-linked vertical parallax shift.
 * Mutates GPU transform directly on DOM ref via passive scroll + rAF.
 */
function useScrollParallax(containerRef, layerRef, { maxShift = 22, enabled = true }) {
  useEffect(() => {
    const container = containerRef.current
    const layer = layerRef.current
    if (!container || !layer) return undefined

    if (!enabled || typeof window === 'undefined') {
      layer.style.transform = 'translate3d(0, 0, 0)'
      return undefined
    }

    let rafId = null
    const update = () => {
      rafId = null
      const rect = container.getBoundingClientRect()
      const vh = window.innerHeight || 800
      if (rect.bottom < -140 || rect.top > vh + 140) return
      const centerOffset = (rect.top + rect.height * 0.5 - vh * 0.5) / (vh + rect.height)
      const clamped = Math.max(-0.5, Math.min(0.5, centerOffset))
      const shiftY = clamped * maxShift * 2
      layer.style.transform = `translate3d(0, ${shiftY.toFixed(1)}px, 0)`
    }

    const onScroll = () => {
      if (rafId === null) {
        rafId = window.requestAnimationFrame(update)
      }
    }

    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll, { passive: true })

    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      if (rafId !== null) window.cancelAnimationFrame(rafId)
      if (layer) layer.style.transform = 'translate3d(0, 0, 0)'
    }
  }, [containerRef, layerRef, maxShift, enabled])
}

const SECTION_GLOW_THEMES = {
  beranda: {
    background:
      'radial-gradient(ellipse 68% 48% at 50% 8%, rgba(16, 185, 129, 0.085), transparent 68%), radial-gradient(ellipse 46% 38% at 88% 76%, rgba(148, 163, 184, 0.04), transparent 70%)',
  },
  simulasi: {
    background:
      'radial-gradient(ellipse 62% 45% at 16% 24%, rgba(16, 185, 129, 0.075), transparent 68%), radial-gradient(ellipse 56% 42% at 86% 74%, rgba(148, 163, 184, 0.048), transparent 70%)',
  },
  hasil: {
    background:
      'radial-gradient(ellipse 60% 45% at 80% 24%, rgba(16, 185, 129, 0.07), transparent 68%), radial-gradient(ellipse 48% 38% at 18% 78%, rgba(148, 163, 184, 0.04), transparent 70%)',
  },
  evaluasi: {
    background:
      'radial-gradient(ellipse 60% 46% at 82% 20%, rgba(16, 185, 129, 0.06), transparent 68%), radial-gradient(ellipse 56% 44% at 14% 80%, rgba(100, 116, 139, 0.065), transparent 70%)',
  },
  markov: {
    background:
      'radial-gradient(ellipse 58% 46% at 20% 28%, rgba(245, 158, 11, 0.068), transparent 68%), radial-gradient(ellipse 52% 40% at 84% 76%, rgba(16, 185, 129, 0.045), transparent 70%)',
  },
  hmm: {
    background:
      'radial-gradient(ellipse 62% 46% at 78% 26%, rgba(99, 102, 241, 0.072), transparent 68%), radial-gradient(ellipse 52% 40% at 18% 78%, rgba(245, 158, 11, 0.048), transparent 70%)',
  },
}

/**
 * Single Global Fixed Background with Seamless Section Mood Cross-Fade (900ms ease).
 * Eliminates all hard horizontal seams between sections.
 */
export function GlobalAmbientBackground({ activeSection = 'beranda' }) {
  const motionEnabled = useMotionEnabled()

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none bg-[#0d1014]"
    >
      {/* Cross-fading Section Mood Layers */}
      {Object.entries(SECTION_GLOW_THEMES).map(([sectionId, style]) => {
        const isActive = activeSection === sectionId
        return (
          <div
            key={sectionId}
            className="absolute inset-0 transition-opacity duration-[900ms] ease-in-out"
            style={{
              ...style,
              opacity: isActive ? 1 : 0,
            }}
          />
        )
      })}

      {/* Soft Global Drifting Orbs (Uniform Across Entire Document) */}
      <div
        className="ambient-glow-orb animate-ambient-drift -top-28 left-[10%] w-[520px] h-[380px]"
        style={{
          background:
            'radial-gradient(circle at center, rgba(16, 185, 129, 0.045) 0%, transparent 72%)',
        }}
      />
      <div
        className="ambient-glow-orb animate-ambient-drift-alt bottom-[-80px] right-[8%] w-[540px] h-[400px]"
        style={{
          background:
            'radial-gradient(circle at center, rgba(148, 163, 184, 0.04) 0%, transparent 72%)',
        }}
      />

      {/* Occasional Calm Mini Airplane Flyby with Faint Dashed Contrail (Upper Background) */}
      {motionEnabled && (
        <svg
          viewBox="0 0 1440 220"
          preserveAspectRatio="xMidYMin slice"
          className="absolute top-12 inset-x-0 w-full h-48 opacity-60"
        >
          <g className="ambient-plane-pass">
            <line
              x1="-150"
              y1="56"
              x2="-8"
              y2="56"
              stroke="rgba(228, 228, 231, 0.24)"
              strokeWidth="1"
              strokeDasharray="4 6"
            />
            <path
              d="M 14 56 L 2 52.5 L -4 45 L -7 45 L -4 52.5 L -11 53.5 L -14 50.5 L -16 50.5 L -14.5 56 L -16 61.5 L -14 61.5 L -11 58.5 L -4 59.5 L -7 67 L -4 67 L 2 59.5 Z"
              fill="#e4e4e7"
              fillOpacity="0.58"
            />
            <circle cx="13" cy="56" r="1.4" fill="#34d399" opacity="0.85" />
          </g>
        </svg>
      )}
    </div>
  )
}

/**
 * Mini 3D CSS Location Pin with tilted perspective base ring (Zero WebGL).
 */
function Mini3DLocationPin({ tone = 'emerald', label = 'A', className = '', active = true }) {
  const isEmerald = tone === 'emerald'
  const stroke = isEmerald ? '#34d399' : '#fbbf24'
  const ringBorder = isEmerald ? 'border-emerald-400/45' : 'border-amber-400/45'
  const glow = isEmerald ? 'rgba(16, 185, 129, 0.25)' : 'rgba(245, 158, 11, 0.22)'

  return (
    <div
      className={`mini-3d-stage ornament-reveal ${className}`}
      data-active={active ? 'true' : 'false'}
    >
      <div className="relative w-16 h-20 flex flex-col items-center justify-center">
        <div className={isEmerald ? 'mini-3d-pin-float' : 'mini-3d-pin-float-alt'}>
          <svg viewBox="0 0 44 54" className="w-9 h-11 drop-shadow-[0_6px_14px_rgba(0,0,0,0.45)]">
            <path
              d="M22 3 C11.5 3 4 10.6 4 20.6 C4 32.2 18.6 45.6 21.1 48.2 C21.6 48.7 22.4 48.7 22.9 48.2 C25.4 45.6 40 32.2 40 20.6 C40 10.6 32.5 3 22 3 Z"
              fill="#13161b"
              fillOpacity="0.85"
              stroke={stroke}
              strokeWidth="1.4"
            />
            <circle cx="22" cy="20" r="8" fill={glow} stroke={stroke} strokeWidth="0.9" />
            <text
              x="22"
              y="23.5"
              textAnchor="middle"
              fill={stroke}
              fontSize="9.5"
              fontWeight="700"
              fontFamily="monospace"
            >
              {label}
            </text>
          </svg>
        </div>

        <div
          className="relative w-12 h-12 -mt-4 flex items-center justify-center"
          style={{ transform: 'rotateX(72deg)' }}
        >
          <span className={`absolute inset-0 rounded-full border ${ringBorder} mini-3d-pin-ring`} />
          <span
            className="w-2.5 h-2.5 rounded-full"
            style={{ backgroundColor: stroke, opacity: 0.55 }}
          />
        </div>
      </div>
    </div>
  )
}

/**
 * Section 02 (#simulasi) — Vertically Masked Corridor Transport Ornaments
 * KRL shuttle, mini car, mini motorcycle along fine curved routes + 3D pins & compass.
 */
export function CorridorDriftBackdrop() {
  const containerRef = useRef(null)
  const layerRef = useRef(null)
  const motionEnabled = useMotionEnabled()
  const inView = useSectionInView(containerRef, motionEnabled)

  useScrollParallax(containerRef, layerRef, { maxShift: 22, enabled: motionEnabled })

  const pathRail = 'M -80 185 C 260 110, 520 265, 840 155 S 1220 92, 1520 142'
  const pathRoadCar = 'M -80 485 C 280 565, 560 410, 890 495 S 1240 540, 1520 442'
  const pathRoadMoto = 'M 1520 755 C 1200 680, 880 825, 560 732 S 200 672, -80 725'

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="backdrop-fade-mask pointer-events-none absolute inset-0 overflow-hidden select-none"
    >
      <div
        ref={layerRef}
        className="absolute inset-x-0 -top-10 -bottom-10 will-change-transform"
      >
        <svg
          viewBox="0 0 1440 960"
          preserveAspectRatio="xMidYMid slice"
          className="w-full h-full opacity-[0.42]"
        >
          <defs>
            <linearGradient id="corridorEmeraldGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#10b981" stopOpacity="0.04" />
              <stop offset="35%" stopColor="#10b981" stopOpacity="0.46" />
              <stop offset="70%" stopColor="#34d399" stopOpacity="0.32" />
              <stop offset="100%" stopColor="#10b981" stopOpacity="0.04" />
            </linearGradient>
            <linearGradient id="corridorAmberGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.04" />
              <stop offset="50%" stopColor="#f59e0b" stopOpacity="0.32" />
              <stop offset="100%" stopColor="#f59e0b" stopOpacity="0.04" />
            </linearGradient>
          </defs>

          {/* Thin Corridor Route Lines */}
          <path d={pathRail} fill="none" stroke="rgba(255,255,255,0.055)" strokeWidth="1" />
          <path d={pathRoadCar} fill="none" stroke="rgba(255,255,255,0.045)" strokeWidth="1" />
          <path d={pathRoadMoto} fill="none" stroke="rgba(255,255,255,0.04)" strokeWidth="1" />

          {/* Animated Dashed Overlays */}
          <path
            d={pathRail}
            fill="none"
            stroke="url(#corridorEmeraldGrad)"
            strokeWidth="1.2"
            strokeDasharray="10 22"
            className="animate-route-stream"
          />
          <path
            d={pathRoadCar}
            fill="none"
            stroke="rgba(228, 228, 231, 0.22)"
            strokeWidth="1"
            strokeDasharray="6 24"
            className="animate-route-stream-slow"
          />
          <path
            d={pathRoadMoto}
            fill="none"
            stroke="url(#corridorAmberGrad)"
            strokeWidth="1.1"
            strokeDasharray="8 24"
            className="animate-route-stream"
          />

          {/* Station & Corridor Light Nodes */}
          <g fill="none" stroke="rgba(255,255,255,0.16)" strokeWidth="0.9">
            <circle cx="310" cy="176" r="3" />
            <circle cx="840" cy="155" r="3.5" stroke="rgba(16,185,129,0.42)" />
            <circle cx="560" cy="462" r="2.5" />
            <circle cx="960" cy="738" r="3.5" stroke="rgba(245,158,11,0.36)" />
          </g>

          {motionEnabled ? (
            <>
              {/* 1. Mini KRL Train Pod along upper rail curve */}
              <g>
                <rect x="-26" y="-2.2" width="22" height="4.4" rx="2.2" fill="#10b981" opacity="0.28" />
                <rect
                  x="-8"
                  y="-3.2"
                  width="20"
                  height="6.4"
                  rx="2.6"
                  fill="#13161b"
                  stroke="#6ee7b7"
                  strokeWidth="1.1"
                />
                <circle cx="6" cy="0" r="1.3" fill="#a7f3d0" />
                <circle cx="0" cy="0" r="1.1" fill="#34d399" />
                <animateMotion
                  dur="16s"
                  repeatCount="indefinite"
                  rotate="auto"
                  keyPoints="0;1;1"
                  keyTimes="0;0.45;1"
                  calcMode="linear"
                  path={pathRail}
                />
                <animate
                  attributeName="opacity"
                  values="0;0.9;0.9;0;0"
                  keyTimes="0;0.04;0.41;0.46;1"
                  dur="16s"
                  repeatCount="indefinite"
                />
              </g>

              {/* 2. Mini Car Silhouette along mid road curve */}
              <g>
                <rect x="-18" y="-1.4" width="14" height="2.8" rx="1.4" fill="#e4e4e7" opacity="0.18" />
                <rect
                  x="-7"
                  y="-3"
                  width="14"
                  height="6"
                  rx="2.2"
                  fill="#13161b"
                  stroke="#d4d4d8"
                  strokeWidth="1"
                />
                <rect x="-3" y="-2" width="6" height="4" rx="1" fill="#a1a1aa" opacity="0.45" />
                <circle cx="6.5" cy="-1.6" r="0.9" fill="#fef08a" opacity="0.85" />
                <circle cx="6.5" cy="1.6" r="0.9" fill="#fef08a" opacity="0.85" />
                <animateMotion
                  dur="20s"
                  begin="-5s"
                  repeatCount="indefinite"
                  rotate="auto"
                  keyPoints="0;1;1"
                  keyTimes="0;0.5;1"
                  calcMode="linear"
                  path={pathRoadCar}
                />
                <animate
                  attributeName="opacity"
                  values="0;0.82;0.82;0;0"
                  keyTimes="0;0.05;0.45;0.51;1"
                  dur="20s"
                  begin="-5s"
                  repeatCount="indefinite"
                />
              </g>

              {/* 3. Mini Motorcycle Light-Dot / Silhouette along lower amber route */}
              <g>
                <line x1="-16" y1="0" x2="-4" y2="0" stroke="#f59e0b" strokeWidth="1.6" strokeOpacity="0.32" strokeLinecap="round" />
                <rect x="-5" y="-1.9" width="10" height="3.8" rx="1.8" fill="#13161b" stroke="#fbbf24" strokeWidth="1" />
                <circle cx="4.5" cy="0" r="1.2" fill="#fde68a" />
                <animateMotion
                  dur="18s"
                  begin="-10s"
                  repeatCount="indefinite"
                  rotate="auto"
                  keyPoints="0;1;1"
                  keyTimes="0;0.42;1"
                  calcMode="linear"
                  path={pathRoadMoto}
                />
                <animate
                  attributeName="opacity"
                  values="0;0.85;0.85;0;0"
                  keyTimes="0;0.04;0.38;0.43;1"
                  dur="18s"
                  begin="-10s"
                  repeatCount="indefinite"
                />
              </g>
            </>
          ) : (
            <g>
              <circle cx="840" cy="155" r="2.2" fill="#34d399" opacity="0.5" />
              <circle cx="560" cy="462" r="2" fill="#e4e4e7" opacity="0.4" />
              <circle cx="960" cy="738" r="2" fill="#fbbf24" opacity="0.45" />
            </g>
          )}
        </svg>

        {/* Floating Mini 3D Origin Pin (A) */}
        <Mini3DLocationPin
          tone="emerald"
          label="A"
          active={inView}
          className="hidden xl:block absolute top-24 right-6 2xl:right-14 opacity-[0.34]"
        />

        {/* Floating Mini 3D Destination Pin (B) */}
        <Mini3DLocationPin
          tone="amber"
          label="B"
          active={inView}
          className="hidden xl:block absolute bottom-28 left-6 2xl:left-14 opacity-[0.32]"
        />

        {/* Rotating Compass / Satellite Telemetry Accent */}
        <div
          className="mini-3d-stage ornament-reveal hidden xl:block absolute top-44 left-5 2xl:left-12 w-20 h-20 opacity-[0.26]"
          data-active={inView ? 'true' : 'false'}
        >
          <div className="mini-3d-gyro-outer w-full h-full">
            <svg viewBox="0 0 100 100" className="w-full h-full">
              <circle
                cx="50"
                cy="50"
                r="42"
                fill="none"
                stroke="rgba(255,255,255,0.28)"
                strokeWidth="0.9"
                strokeDasharray="4 6"
              />
              <circle
                cx="50"
                cy="50"
                r="26"
                fill="none"
                stroke="rgba(16,185,129,0.5)"
                strokeWidth="1"
              />
              <rect x="46" y="5" width="8" height="4" rx="1" fill="#34d399" />
              <line x1="40" y1="7" x2="60" y2="7" stroke="#6ee7b7" strokeWidth="1" />
            </svg>
            <span className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full bg-emerald-400 animate-live-breath" />
          </div>
        </div>
      </div>
    </div>
  )
}

/**
 * True 6-face Pure CSS preserve-3d Isometric Wireframe Data Cube + Inner Prism Core.
 */
function IsometricDataCube({ active = true }) {
  return (
    <div
      className="mini-3d-stage ornament-reveal hidden sm:block absolute top-16 right-5 lg:right-14 w-24 h-24 sm:w-28 sm:h-28"
      data-active={active ? 'true' : 'false'}
    >
      <div className={`mini-3d-cube-shell ${active ? 'mini-3d-cube-active' : ''}`}>
        <div className="mini-3d-cube">
          <div className="mini-3d-face mini-3d-face-front" />
          <div className="mini-3d-face mini-3d-face-back" />
          <div className="mini-3d-face mini-3d-face-right" />
          <div className="mini-3d-face mini-3d-face-left" />
          <div className="mini-3d-face mini-3d-face-top" />
          <div className="mini-3d-face mini-3d-face-bottom" />
          <div className="mini-3d-core-prism" />
        </div>
      </div>
    </div>
  )
}

/**
 * Isometric 3D Radar Ring with calm sweep + periodic telemetry ping (~9s rhythm).
 */
function IsometricRadarRing({ active = true }) {
  return (
    <div
      className="mini-3d-stage ornament-reveal hidden sm:block absolute bottom-14 left-4 lg:left-14 w-28 h-28"
      data-active={active ? 'true' : 'false'}
    >
      <div
        className="relative w-full h-full transition-all duration-700"
        style={{
          transformStyle: 'preserve-3d',
          transform: active
            ? 'rotateX(62deg) rotateZ(-18deg) scale(1)'
            : 'rotateX(70deg) rotateZ(-28deg) scale(0.9)',
        }}
      >
        <div className="absolute inset-0 rounded-full border border-emerald-400/35" />
        <div className="absolute inset-4 rounded-full border border-dashed border-white/25" />
        <div className="absolute inset-8 rounded-full border border-emerald-400/25" />
        <div className="absolute inset-x-0 top-1/2 h-px bg-white/15" />
        <div className="absolute inset-y-0 left-1/2 w-px bg-white/15" />

        <div
          className="mini-3d-radar-sweep absolute inset-1 rounded-full"
          style={{
            background:
              'conic-gradient(from 0deg, rgba(16, 185, 129, 0.34) 0deg, rgba(16, 185, 129, 0.08) 42deg, transparent 78deg)',
          }}
        />

        <span className="mini-3d-radar-ping absolute top-[26%] right-[24%] w-2 h-2 rounded-full bg-emerald-400" />
        <span className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full bg-emerald-300" />
      </div>
    </div>
  )
}

/**
 * Section 04 (#evaluasi) — Vertically Masked Signal Lattice + 3D Data Cube & Radar Ring
 */
export function SignalLatticeBackdrop() {
  const containerRef = useRef(null)
  const layerRef = useRef(null)
  const motionEnabled = useMotionEnabled()
  const inView = useSectionInView(containerRef, motionEnabled)

  useScrollParallax(containerRef, layerRef, { maxShift: 20, enabled: motionEnabled })

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="backdrop-fade-mask pointer-events-none absolute inset-0 overflow-hidden select-none"
    >
      <div
        ref={layerRef}
        className="absolute inset-x-0 -top-8 -bottom-8 will-change-transform"
      >
        <svg
          viewBox="0 0 1440 640"
          preserveAspectRatio="xMidYMid slice"
          className="w-full h-full opacity-[0.3]"
        >
          <defs>
            <linearGradient id="signalLineGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#10b981" stopOpacity="0" />
              <stop offset="45%" stopColor="#10b981" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#10b981" stopOpacity="0" />
            </linearGradient>
          </defs>

          <g stroke="rgba(255,255,255,0.05)" strokeWidth="1" fill="none">
            <line x1="0" y1="112" x2="1440" y2="112" />
            <line x1="0" y1="318" x2="1440" y2="318" />
            <line x1="0" y1="524" x2="1440" y2="524" />
            <line x1="160" y1="0" x2="480" y2="640" />
            <line x1="1280" y1="0" x2="960" y2="640" />
          </g>

          <line
            x1="0"
            y1="112"
            x2="1440"
            y2="112"
            stroke="url(#signalLineGrad)"
            strokeWidth="1.25"
            strokeDasharray="90 420"
            className="animate-signal-sweep"
          />
          <line
            x1="0"
            y1="318"
            x2="1440"
            y2="318"
            stroke="rgba(228, 228, 231, 0.24)"
            strokeWidth="1"
            strokeDasharray="65 460"
            className="animate-signal-sweep-reverse"
          />
          <line
            x1="0"
            y1="524"
            x2="1440"
            y2="524"
            stroke="url(#signalLineGrad)"
            strokeWidth="1.1"
            strokeDasharray="75 430"
            className="animate-signal-sweep-slow"
          />

          <g stroke="rgba(255,255,255,0.16)" strokeWidth="1">
            <path d="M 216 108 L 216 116 M 212 112 L 220 112" />
            <path d="M 1224 108 L 1224 116 M 1220 112 L 1228 112" />
            <path d="M 319 314 L 319 322 M 315 318 L 323 318" />
            <path d="M 1121 314 L 1121 322 M 1117 318 L 1125 318" />
          </g>
        </svg>

        <IsometricDataCube active={inView} />
        <IsometricRadarRing active={inView} />

        {/* Orbiting Data Nodes */}
        <div
          className="mini-3d-stage ornament-reveal hidden md:block absolute bottom-16 right-10 lg:right-24 w-24 h-24 opacity-[0.24]"
          data-active={inView ? 'true' : 'false'}
        >
          <div
            className="w-full h-full"
            style={{
              transformStyle: 'preserve-3d',
              transform: 'rotateX(68deg) rotateY(-16deg)',
            }}
          >
            <div className="mini-3d-orbit-spin relative w-full h-full rounded-full border border-dashed border-white/30">
              <span className="absolute -top-1 left-1/2 -translate-x-1/2 w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(16,185,129,0.7)]" />
              <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-1.5 h-1.5 rounded-full bg-zinc-300" />
              <span className="absolute top-1/2 -right-1 -translate-y-1/2 w-1.5 h-1.5 rounded-full bg-amber-400/80" />
            </div>
            <div className="absolute inset-5 rounded-full border border-emerald-500/30" />
          </div>
        </div>
      </div>
    </div>
  )
}

/**
 * Subtle Masked Route-Arc Backdrop for #hasil, #markov, and #hmm
 * Keeps light ambient transport/node continuity across lower storytelling sections.
 */
export function SubtleTransitBackdrop({ tone = 'emerald' }) {
  const motionEnabled = useMotionEnabled()
  const accent =
    tone === 'amber' ? '#f59e0b' : tone === 'indigo' ? '#818cf8' : '#10b981'
  const pathCurve =
    tone === 'amber'
      ? 'M -80 260 C 320 190, 740 340, 1120 220 S 1360 180, 1520 210'
      : 'M -80 310 C 340 390, 720 220, 1100 320 S 1340 350, 1520 290'

  return (
    <div
      aria-hidden="true"
      className="backdrop-fade-mask pointer-events-none absolute inset-0 overflow-hidden select-none"
    >
      <svg
        viewBox="0 0 1440 520"
        preserveAspectRatio="xMidYMid slice"
        className="w-full h-full opacity-[0.26]"
      >
        <path
          d={pathCurve}
          fill="none"
          stroke="rgba(255,255,255,0.06)"
          strokeWidth="1"
        />
        <path
          d={pathCurve}
          fill="none"
          stroke={accent}
          strokeOpacity="0.45"
          strokeWidth="1.15"
          strokeDasharray="7 22"
          className="animate-route-stream-slow"
        />
        {motionEnabled && (
          <g>
            <circle r="2.8" fill={accent} opacity="0.85" />
            <circle r="7" fill={accent} opacity="0.16" />
            <animateMotion
              dur="22s"
              repeatCount="indefinite"
              path={pathCurve}
            />
          </g>
        )}
      </svg>
    </div>
  )
}
