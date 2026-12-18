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
 * Mutates GPU transform directly on the DOM ref via passive scroll + rAF (zero React re-renders).
 */
function useScrollParallax(containerRef, layerRef, { maxShift = 24, enabled = true }) {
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

    const scrollHost = container.closest('[data-card-scroller="true"]') || window

    update()
    scrollHost.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll, { passive: true })

    return () => {
      scrollHost.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      if (rafId !== null) window.cancelAnimationFrame(rafId)
      if (layer) layer.style.transform = 'translate3d(0, 0, 0)'
    }
  }, [containerRef, layerRef, maxShift, enabled])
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
        {/* Floating 3D Pin Body */}
        <div className={isEmerald ? 'mini-3d-pin-float' : 'mini-3d-pin-float-alt'}>
          <svg viewBox="0 0 44 54" className="w-9 h-11 drop-shadow-[0_6px_14px_rgba(0,0,0,0.45)]">
            <path
              d="M22 3 C11.5 3 4 10.6 4 20.6 C4 32.2 18.6 45.6 21.1 48.2 C21.6 48.7 22.4 48.7 22.9 48.2 C25.4 45.6 40 32.2 40 20.6 C40 10.6 32.5 3 22 3 Z"
              fill="#13161b"
              fillOpacity="0.88"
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

        {/* Tilted 3D Perspective Base Radar Ring */}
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
 * Section 02 (#simulasi) — Corridor Drift + Thematic Mini 3D Ornaments
 * Floating 3D location pins, rotating compass/satellite telemetry ring,
 * and a periodic mini KRL/commuter shuttle traversing the Jakarta corridor curve.
 */
export function CorridorDriftBackdrop() {
  const containerRef = useRef(null)
  const layerRef = useRef(null)
  const motionEnabled = useMotionEnabled()
  const inView = useSectionInView(containerRef, motionEnabled)

  useScrollParallax(containerRef, layerRef, { maxShift: 26, enabled: motionEnabled })

  const pathPrimary = 'M -80 185 C 260 110, 520 265, 840 155 S 1220 92, 1520 142'
  const pathSecondary = 'M -80 475 C 280 555, 560 400, 890 490 S 1240 535, 1520 438'
  const pathRail = 'M -80 780 C 300 698, 620 835, 960 738 S 1280 662, 1520 718'

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden select-none"
    >
      {/* Soft drifting ambient radial glows */}
      <div
        className="ambient-glow-orb animate-ambient-drift -top-24 left-[8%] w-[480px] h-[360px]"
        style={{
          background:
            'radial-gradient(circle at center, rgba(16, 185, 129, 0.068) 0%, rgba(16, 185, 129, 0.015) 45%, transparent 72%)',
        }}
      />
      <div
        className="ambient-glow-orb animate-ambient-drift-alt top-[44%] right-[4%] w-[520px] h-[400px]"
        style={{
          background:
            'radial-gradient(circle at center, rgba(148, 163, 184, 0.05) 0%, rgba(16, 185, 129, 0.02) 48%, transparent 72%)',
        }}
      />
      <div
        className="ambient-glow-orb animate-ambient-drift bottom-[-60px] left-[28%] w-[440px] h-[300px]"
        style={{
          background:
            'radial-gradient(circle at center, rgba(245, 158, 11, 0.042) 0%, transparent 70%)',
        }}
      />

      {/* Scroll-linked Corridor SVG + Mini 3D Ornaments Layer */}
      <div
        ref={layerRef}
        className="absolute inset-x-0 -top-10 -bottom-10 will-change-transform"
      >
        <svg
          viewBox="0 0 1440 960"
          preserveAspectRatio="xMidYMid slice"
          className="w-full h-full opacity-[0.44]"
        >
          <defs>
            <linearGradient id="corridorEmeraldGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#10b981" stopOpacity="0.06" />
              <stop offset="35%" stopColor="#10b981" stopOpacity="0.48" />
              <stop offset="70%" stopColor="#34d399" stopOpacity="0.34" />
              <stop offset="100%" stopColor="#10b981" stopOpacity="0.05" />
            </linearGradient>
            <linearGradient id="corridorRailGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.04" />
              <stop offset="50%" stopColor="#f59e0b" stopOpacity="0.32" />
              <stop offset="100%" stopColor="#f59e0b" stopOpacity="0.04" />
            </linearGradient>
            <radialGradient id="beaconEmerald" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#34d399" stopOpacity="0.95" />
              <stop offset="45%" stopColor="#10b981" stopOpacity="0.35" />
              <stop offset="100%" stopColor="#10b981" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="beaconAmber" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#fbbf24" stopOpacity="0.9" />
              <stop offset="50%" stopColor="#f59e0b" stopOpacity="0.3" />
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
            strokeWidth="1.15"
            strokeDasharray="8 24"
            className="animate-route-stream"
          />

          {/* Corridor Station / Node Anchors */}
          <g fill="none" stroke="rgba(255,255,255,0.16)" strokeWidth="0.9">
            <circle cx="310" cy="176" r="3" />
            <circle cx="840" cy="155" r="3.5" stroke="rgba(16,185,129,0.38)" />
            <circle cx="560" cy="462" r="2.5" />
            <circle cx="960" cy="738" r="3.5" stroke="rgba(245,158,11,0.34)" />
          </g>

          {/* Periodic Iconic Mini Commuter Shuttle / Vehicle traversing Jakarta corridor with ~8s rest rhythm */}
          {motionEnabled ? (
            <>
              {/* Mini KRL / Shuttle pod along primary corridor (15s total: ~6s glide + ~9s calm pause) */}
              <g>
                <rect x="-26" y="-2.2" width="22" height="4.4" rx="2.2" fill="#10b981" opacity="0.28" />
                <rect
                  x="-8"
                  y="-3.2"
                  width="18"
                  height="6.4"
                  rx="2.6"
                  fill="#13161b"
                  stroke="#6ee7b7"
                  strokeWidth="1.1"
                />
                <circle cx="5" cy="0" r="1.4" fill="#a7f3d0" />
                <circle cx="-1" cy="0" r="1.2" fill="#34d399" />
                <animateMotion
                  dur="15s"
                  repeatCount="indefinite"
                  rotate="auto"
                  keyPoints="0;1;1"
                  keyTimes="0;0.42;1"
                  calcMode="linear"
                  path={pathPrimary}
                />
                <animate
                  attributeName="opacity"
                  values="0;0.95;0.95;0;0"
                  keyTimes="0;0.04;0.38;0.43;1"
                  dur="15s"
                  repeatCount="indefinite"
                />
              </g>

              {/* Secondary subtle commuter pulse beacon (19s total: ~7s pass + ~12s calm pause) */}
              <g>
                <circle r="9" fill="url(#beaconAmber)" opacity="0.8" />
                <rect
                  x="-5"
                  y="-2.4"
                  width="11"
                  height="4.8"
                  rx="2"
                  fill="#fcd34d"
                />
                <animateMotion
                  dur="19s"
                  begin="-7s"
                  repeatCount="indefinite"
                  rotate="auto"
                  keyPoints="0;1;1"
                  keyTimes="0;0.38;1"
                  calcMode="linear"
                  path={pathRail}
                />
                <animate
                  attributeName="opacity"
                  values="0;0.88;0.88;0;0"
                  keyTimes="0;0.04;0.34;0.39;1"
                  dur="19s"
                  begin="-7s"
                  repeatCount="indefinite"
                />
              </g>
            </>
          ) : (
            <g>
              <circle cx="840" cy="155" r="2.2" fill="#34d399" opacity="0.55" />
              <circle cx="960" cy="738" r="2" fill="#fbbf24" opacity="0.45" />
            </g>
          )}
        </svg>

        {/* Ornament #1: Floating Mini 3D Origin Pin (upper-right margin) */}
        <Mini3DLocationPin
          tone="emerald"
          label="A"
          active={inView}
          className="hidden xl:block absolute top-20 right-6 2xl:right-14 opacity-[0.42]"
        />

        {/* Ornament #2: Floating Mini 3D Destination Pin (lower-left margin) */}
        <Mini3DLocationPin
          tone="amber"
          label="B"
          active={inView}
          className="hidden xl:block absolute bottom-24 left-6 2xl:left-14 opacity-[0.38]"
        />

        {/* Ornament #3: Thin Rotating Compass / Satellite Telemetry Accent (mid-left / upper-left margin) */}
        <div
          className="mini-3d-stage ornament-reveal hidden xl:block absolute top-44 left-5 2xl:left-12 w-20 h-20 opacity-[0.3]"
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
              {/* Tiny satellite dish/body node on outer orbit */}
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
      className="mini-3d-stage ornament-reveal hidden sm:block absolute top-12 right-5 lg:right-14 w-24 h-24 sm:w-28 sm:h-28"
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

          {/* Floating inner emerald prism core */}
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
      className="mini-3d-stage ornament-reveal hidden sm:block absolute bottom-10 left-4 lg:left-14 w-28 h-28"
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
        {/* Outer & inner calibrated rings */}
        <div className="absolute inset-0 rounded-full border border-emerald-400/35" />
        <div className="absolute inset-4 rounded-full border border-dashed border-white/25" />
        <div className="absolute inset-8 rounded-full border border-emerald-400/25" />

        {/* Crosshair axis */}
        <div className="absolute inset-x-0 top-1/2 h-px bg-white/15" />
        <div className="absolute inset-y-0 left-1/2 w-px bg-white/15" />

        {/* Calm rotating radar sweep sector */}
        <div
          className="mini-3d-radar-sweep absolute inset-1 rounded-full"
          style={{
            background:
              'conic-gradient(from 0deg, rgba(16, 185, 129, 0.36) 0deg, rgba(16, 185, 129, 0.08) 42deg, transparent 78deg)',
          }}
        />

        {/* Periodic radar telemetry ping blip */}
        <span className="mini-3d-radar-ping absolute top-[26%] right-[24%] w-2 h-2 rounded-full bg-emerald-400" />
        <span className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full bg-emerald-300" />
      </div>
    </div>
  )
}

/**
 * Section 03 (#metodologi) — Signal Lattice + Reactive Isometric 3D Data Cube & Radar Ring
 */
export function SignalLatticeBackdrop() {
  const containerRef = useRef(null)
  const layerRef = useRef(null)
  const motionEnabled = useMotionEnabled()
  const inView = useSectionInView(containerRef, motionEnabled)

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
            'radial-gradient(circle at center, rgba(16, 185, 129, 0.065) 0%, rgba(16, 185, 129, 0.015) 45%, transparent 72%)',
        }}
      />
      <div
        className="ambient-glow-orb animate-ambient-drift bottom-[-40px] left-[6%] w-[440px] h-[320px]"
        style={{
          background:
            'radial-gradient(circle at center, rgba(148, 163, 184, 0.045) 0%, transparent 70%)',
        }}
      />

      {/* Scroll-linked Signal Lattice + Reactive Mini 3D Objects Layer */}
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

        {/* Reactive Isometric 3D Data Cube / Prism (top-right edge) */}
        <IsometricDataCube active={inView} />

        {/* Reactive Isometric 3D Radar Ring (bottom-left edge) */}
        <IsometricRadarRing active={inView} />

        {/* Orbiting Data Nodes (lower-right edge) */}
        <div
          className="mini-3d-stage ornament-reveal hidden md:block absolute bottom-12 right-10 lg:right-24 w-24 h-24 opacity-[0.26]"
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
