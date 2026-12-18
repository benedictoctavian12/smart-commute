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

/**
 * Lightweight scroll-linked vertical parallax shift.
 * Mutates GPU transform directly on the DOM ref via passive scroll + rAF (zero React re-renders).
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
      // Skip offscreen work
      if (rect.bottom < -120 || rect.top > vh + 120) return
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

/**
 * Section 02 (#simulasi) — Corridor Drift Backdrop
 * Abstract SVG route corridors with periodic mini transit pulse beacons and drifting ambient glow.
 */
export function CorridorDriftBackdrop() {
  const containerRef = useRef(null)
  const layerRef = useRef(null)
  const motionEnabled = useMotionEnabled()

  useScrollParallax(containerRef, layerRef, { maxShift: 26, enabled: motionEnabled })

  const pathPrimary = 'M -60 190 C 260 115, 520 265, 840 155 S 1220 95, 1500 145'
  const pathSecondary = 'M -60 460 C 280 540, 560 390, 890 480 S 1240 530, 1500 430'
  const pathRail = 'M -60 760 C 300 680, 620 820, 960 725 S 1280 650, 1500 710'

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden select-none"
    >
      {/* Soft drifting ambient radial glows (prevents flat black canvas) */}
      <div
        className="ambient-glow-orb animate-ambient-drift -top-24 left-[8%] w-[480px] h-[360px]"
        style={{
          background:
            'radial-gradient(circle at center, rgba(16, 185, 129, 0.065) 0%, rgba(16, 185, 129, 0.015) 45%, transparent 72%)',
        }}
      />
      <div
        className="ambient-glow-orb animate-ambient-drift-alt top-[42%] right-[4%] w-[520px] h-[400px]"
        style={{
          background:
            'radial-gradient(circle at center, rgba(148, 163, 184, 0.05) 0%, rgba(16, 185, 129, 0.02) 48%, transparent 72%)',
        }}
      />
      <div
        className="ambient-glow-orb animate-ambient-drift bottom-[-60px] left-[28%] w-[440px] h-[300px]"
        style={{
          background:
            'radial-gradient(circle at center, rgba(245, 158, 11, 0.04) 0%, transparent 70%)',
        }}
      />

      {/* Scroll-linked Corridor SVG Layer */}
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
              <stop offset="0%" stopColor="#10b981" stopOpacity="0.06" />
              <stop offset="35%" stopColor="#10b981" stopOpacity="0.45" />
              <stop offset="70%" stopColor="#34d399" stopOpacity="0.32" />
              <stop offset="100%" stopColor="#10b981" stopOpacity="0.05" />
            </linearGradient>
            <linearGradient id="corridorRailGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.04" />
              <stop offset="50%" stopColor="#f59e0b" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#f59e0b" stopOpacity="0.04" />
            </linearGradient>
            <radialGradient id="beaconEmerald" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#34d399" stopOpacity="0.95" />
              <stop offset="45%" stopColor="#10b981" stopOpacity="0.35" />
              <stop offset="100%" stopColor="#10b981" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="beaconAmber" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#fbbf24" stopOpacity="0.85" />
              <stop offset="50%" stopColor="#f59e0b" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* Subtle static corridor base tracks */}
          <path d={pathPrimary} fill="none" stroke="rgba(255,255,255,0.055)" strokeWidth="1" />
          <path d={pathSecondary} fill="none" stroke="rgba(255,255,255,0.045)" strokeWidth="1" />
          <path d={pathRail} fill="none" stroke="rgba(255,255,255,0.04)" strokeWidth="1" />

          {/* Calm flowing dashed overlays */}
          <path
            d={pathPrimary}
            fill="none"
            stroke="url(#corridorEmeraldGrad)"
            strokeWidth="1.25"
            strokeDasharray="10 22"
            className="animate-route-stream"
          />
          <path
            d={pathSecondary}
            fill="none"
            stroke="rgba(228, 228, 231, 0.22)"
            strokeWidth="1"
            strokeDasharray="6 26"
            className="animate-route-stream-slow"
          />
          <path
            d={pathRail}
            fill="none"
            stroke="url(#corridorRailGrad)"
            strokeWidth="1.1"
            strokeDasharray="8 24"
            className="animate-route-stream"
          />

          {/* Minimal corridor intersection anchors */}
          <g fill="none" stroke="rgba(255,255,255,0.14)" strokeWidth="0.9">
            <circle cx="310" cy="176" r="3" />
            <circle cx="840" cy="155" r="3.5" stroke="rgba(16,185,129,0.32)" />
            <circle cx="560" cy="450" r="2.5" />
            <circle cx="960" cy="725" r="3" stroke="rgba(245,158,11,0.28)" />
          </g>

          {/* Periodic mini transit pulse beacons traversing corridors */}
          {motionEnabled ? (
            <>
              <g>
                <circle r="10" fill="url(#beaconEmerald)">
                  <animateMotion dur="17s" repeatCount="indefinite" path={pathPrimary} />
                </circle>
                <circle r="2.2" fill="#6ee7b7">
                  <animateMotion dur="17s" repeatCount="indefinite" path={pathPrimary} />
                </circle>
              </g>

              <g>
                <circle r="8" fill="url(#beaconEmerald)" opacity="0.7">
                  <animateMotion dur="23s" begin="-9s" repeatCount="indefinite" path={pathSecondary} />
                </circle>
                <circle r="1.8" fill="#e4e4e7" opacity="0.85">
                  <animateMotion dur="23s" begin="-9s" repeatCount="indefinite" path={pathSecondary} />
                </circle>
              </g>

              <g>
                <circle r="9" fill="url(#beaconAmber)" opacity="0.75">
                  <animateMotion dur="21s" begin="-5s" repeatCount="indefinite" path={pathRail} />
                </circle>
                <circle r="2" fill="#fcd34d" opacity="0.9">
                  <animateMotion dur="21s" begin="-5s" repeatCount="indefinite" path={pathRail} />
                </circle>
              </g>
            </>
          ) : (
            <g>
              <circle cx="840" cy="155" r="2.2" fill="#34d399" opacity="0.55" />
              <circle cx="960" cy="725" r="2" fill="#fbbf24" opacity="0.45" />
            </g>
          )}
        </svg>
      </div>
    </div>
  )
}

/**
 * Section 03 (#metodologi) — Signal Lattice & Lightweight Mini 3D CSS Accents
 * Pure CSS preserve-3d + SVG wireframes (zero WebGL Canvas) + slow traveling signal lattice.
 */
export function SignalLatticeBackdrop() {
  const containerRef = useRef(null)
  const layerRef = useRef(null)
  const motionEnabled = useMotionEnabled()

  useScrollParallax(containerRef, layerRef, { maxShift: 22, enabled: motionEnabled })

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden select-none"
    >
      {/* Ambient architectural soft depth */}
      <div
        className="ambient-glow-orb animate-ambient-drift-alt -top-20 right-[10%] w-[460px] h-[340px]"
        style={{
          background:
            'radial-gradient(circle at center, rgba(16, 185, 129, 0.06) 0%, rgba(16, 185, 129, 0.015) 45%, transparent 72%)',
        }}
      />
      <div
        className="ambient-glow-orb animate-ambient-drift bottom-[-40px] left-[6%] w-[440px] h-[320px]"
        style={{
          background:
            'radial-gradient(circle at center, rgba(148, 163, 184, 0.045) 0%, transparent 70%)',
        }}
      />

      {/* Scroll-linked Signal Lattice + Mini 3D Accent Layer */}
      <div
        ref={layerRef}
        className="absolute inset-x-0 -top-8 -bottom-8 will-change-transform"
      >
        {/* Fine Signal Lattice SVG */}
        <svg
          viewBox="0 0 1440 640"
          preserveAspectRatio="xMidYMid slice"
          className="w-full h-full opacity-[0.34]"
        >
          <defs>
            <linearGradient id="signalLineGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#10b981" stopOpacity="0" />
              <stop offset="45%" stopColor="#10b981" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#10b981" stopOpacity="0" />
            </linearGradient>
          </defs>

          {/* Subtle horizontal & diagonal architectural lattice lines */}
          <g stroke="rgba(255,255,255,0.05)" strokeWidth="1" fill="none">
            <line x1="0" y1="112" x2="1440" y2="112" />
            <line x1="0" y1="318" x2="1440" y2="318" />
            <line x1="0" y1="524" x2="1440" y2="524" />
            <line x1="160" y1="0" x2="480" y2="640" />
            <line x1="1280" y1="0" x2="960" y2="640" />
          </g>

          {/* Traveling thin signal pulses */}
          <line
            x1="0"
            y1="112"
            x2="1440"
            y2="112"
            stroke="url(#signalLineGrad)"
            strokeWidth="1.25"
            strokeDasharray="90 360"
            className="animate-signal-sweep"
          />
          <line
            x1="0"
            y1="318"
            x2="1440"
            y2="318"
            stroke="rgba(228, 228, 231, 0.24)"
            strokeWidth="1"
            strokeDasharray="65 420"
            className="animate-signal-sweep-reverse"
          />
          <line
            x1="0"
            y1="524"
            x2="1440"
            y2="524"
            stroke="url(#signalLineGrad)"
            strokeWidth="1.1"
            strokeDasharray="75 390"
            className="animate-signal-sweep-slow"
          />

          {/* Tiny lattice intersection markers */}
          <g stroke="rgba(255,255,255,0.16)" strokeWidth="1">
            <path d="M 216 108 L 216 116 M 212 112 L 220 112" />
            <path d="M 1224 108 L 1224 116 M 1220 112 L 1228 112" />
            <path d="M 319 314 L 319 322 M 315 318 L 323 318" />
            <path d="M 1121 314 L 1121 322 M 1117 318 L 1125 318" />
          </g>
        </svg>

        {/* Mini 3D Accent #1: Rotating Compass / Gyroscope Ring (top-right edge) */}
        <div className="mini-3d-stage absolute top-10 right-4 sm:right-10 lg:right-16 w-28 h-28 sm:w-32 sm:h-32 opacity-[0.26]">
          <div className="mini-3d-gyro-outer w-full h-full">
            {/* Outer Compass Ring */}
            <svg viewBox="0 0 120 120" className="absolute inset-0 w-full h-full">
              <circle
                cx="60"
                cy="60"
                r="52"
                fill="none"
                stroke="rgba(16, 185, 129, 0.55)"
                strokeWidth="1"
                strokeDasharray="4 6"
              />
              <circle
                cx="60"
                cy="60"
                r="44"
                fill="none"
                stroke="rgba(255, 255, 255, 0.28)"
                strokeWidth="0.75"
              />
              <line x1="60" y1="3" x2="60" y2="12" stroke="#10b981" strokeWidth="1.2" />
              <line x1="60" y1="108" x2="60" y2="117" stroke="rgba(255,255,255,0.4)" strokeWidth="1" />
              <line x1="3" y1="60" x2="12" y2="60" stroke="rgba(255,255,255,0.4)" strokeWidth="1" />
              <line x1="108" y1="60" x2="117" y2="60" stroke="rgba(255,255,255,0.4)" strokeWidth="1" />
            </svg>

            {/* Inner Orthogonal 3D Ring */}
            <div className="mini-3d-gyro-inner absolute inset-3">
              <svg viewBox="0 0 100 100" className="w-full h-full">
                <circle
                  cx="50"
                  cy="50"
                  r="42"
                  fill="none"
                  stroke="rgba(255, 255, 255, 0.4)"
                  strokeWidth="1"
                />
                <circle cx="50" cy="8" r="2.2" fill="#34d399" />
              </svg>
            </div>

            {/* Center Pinpoint */}
            <span className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full bg-emerald-400 animate-live-breath" />
          </div>
        </div>

        {/* Mini 3D Accent #2: Rotating Wireframe Octahedron (bottom-left edge) */}
        <div className="mini-3d-stage hidden sm:block absolute bottom-12 left-4 lg:left-14 w-24 h-24 opacity-[0.24]">
          <div className="mini-3d-octahedron w-full h-full">
            {[0, 60, 120].map((deg) => (
              <svg
                key={deg}
                viewBox="0 0 100 100"
                className="absolute inset-0 w-full h-full"
                style={{ transform: `rotateY(${deg}deg)` }}
              >
                <polygon
                  points="50,8 88,50 50,92 12,50"
                  fill="none"
                  stroke={deg === 0 ? 'rgba(16, 185, 129, 0.65)' : 'rgba(255, 255, 255, 0.34)'}
                  strokeWidth="1"
                />
              </svg>
            ))}
            <svg
              viewBox="0 0 100 100"
              className="absolute inset-0 w-full h-full"
              style={{ transform: 'rotateX(90deg)' }}
            >
              <polygon
                points="50,12 88,50 50,88 12,50"
                fill="none"
                stroke="rgba(16, 185, 129, 0.45)"
                strokeWidth="0.9"
              />
            </svg>
          </div>
        </div>

        {/* Mini 3D Accent #3: Orbiting Data Nodes (lower-right edge) */}
        <div className="mini-3d-stage hidden md:block absolute bottom-10 right-10 lg:right-24 w-24 h-24 opacity-[0.25]">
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
 * Animated Section Divider — Line-draw + subtle emerald pulse sweep upon entering viewport.
 */
export function SectionRule() {
  const ref = useRef(null)
  const motionEnabled = useMotionEnabled()
  const [drawn, setDrawn] = useState(!motionEnabled)

  useEffect(() => {
    if (!motionEnabled) return undefined
    const el = ref.current
    if (!el || typeof IntersectionObserver === 'undefined') return undefined

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setDrawn(true)
          observer.disconnect()
        }
      },
      { threshold: 0.25, rootMargin: '0px 0px -24px 0px' }
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [motionEnabled])

  const isDrawn = !motionEnabled || drawn

  return (
    <div
      ref={ref}
      aria-hidden="true"
      className="w-full max-w-6xl mx-auto px-4 sm:px-6"
    >
      <div
        className="section-rule-track relative h-px w-full overflow-hidden"
        data-drawn={isDrawn ? 'true' : 'false'}
      >
        <div className="section-rule-line h-full w-full bg-gradient-to-r from-transparent via-white/15 to-transparent" />
        <div className="section-rule-pulse absolute top-0 left-0 h-full w-32 bg-gradient-to-r from-transparent via-emerald-400/80 to-transparent" />
      </div>
    </div>
  )
}
