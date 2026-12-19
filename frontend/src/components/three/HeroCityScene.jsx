import { useEffect, useState } from 'react'
import { useLiteMode } from './use3DPerformance'

function useHeroMotionEnabled(paused) {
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

  return !paused && !liteMode && !reducedMotion
}

/**
 * Lightweight CSS 3D + SVG Hero Backdrop for #beranda (Zero WebGL Canvas).
 * Features a periodic iconic KRL commuter shuttle gliding along a subtle elevated track
 * and a calm weather-monitoring drone flyby on staggered intervals (6-12s+ rest rhythm).
 */
export default function HeroCityScene({ paused = false, className = '' }) {
  const motionEnabled = useHeroMotionEnabled(paused)

  return (
    <div
      aria-hidden="true"
      className={`backdrop-fade-mask pointer-events-none select-none absolute inset-0 overflow-hidden ${className}`}
    >
      {/* Soft top-right atmospheric depth glow */}
      <div
        className="ambient-glow-orb animate-ambient-drift -top-24 right-[6%] w-[520px] h-[340px]"
        style={{
          background:
            'radial-gradient(circle at center, rgba(16, 185, 129, 0.085) 0%, rgba(16, 185, 129, 0.02) 48%, transparent 72%)',
        }}
      />

      {/* Subtle CSS 3D Perspective Horizon Plane (lower-right background depth) */}
      <div className="mini-3d-stage hidden sm:block absolute bottom-4 right-[-4%] w-[64%] h-44 opacity-[0.22]">
        <div
          className="w-full h-full"
          style={{
            transform: 'rotateX(72deg) rotateZ(-8deg)',
            transformOrigin: '50% 80%',
          }}
        >
          <svg viewBox="0 0 800 220" preserveAspectRatio="none" className="w-full h-full">
            <g stroke="rgba(255,255,255,0.16)" strokeWidth="0.9">
              <line x1="0" y1="40" x2="800" y2="40" />
              <line x1="0" y1="95" x2="800" y2="95" />
              <line x1="0" y1="150" x2="800" y2="150" />
              <line x1="120" y1="0" x2="60" y2="220" />
              <line x1="280" y1="0" x2="250" y2="220" />
              <line x1="440" y1="0" x2="450" y2="220" />
              <line x1="600" y1="0" x2="650" y2="220" />
            </g>
          </svg>
        </div>
      </div>

      {/* Main Horizon Curves + Periodic Weather Drone & Iconic KRL Commuter Shuttle */}
      <svg
        viewBox="0 0 1440 560"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 w-full h-full"
      >
        <defs>
          <linearGradient id="heroKrlTrail" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#10b981" stopOpacity="0" />
            <stop offset="65%" stopColor="#10b981" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#6ee7b7" stopOpacity="0.95" />
          </linearGradient>
          <linearGradient id="heroDroneTrail" x1="100%" y1="0%" x2="0%" y2="0%">
            <stop offset="0%" stopColor="#e4e4e7" stopOpacity="0" />
            <stop offset="70%" stopColor="#a1a1aa" stopOpacity="0.32" />
            <stop offset="100%" stopColor="#34d399" stopOpacity="0.85" />
          </linearGradient>
          <linearGradient id="heroSkylineFade" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.02" />
            <stop offset="55%" stopColor="#ffffff" stopOpacity="0.1" />
            <stop offset="85%" stopColor="#10b981" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0.02" />
          </linearGradient>
        </defs>

        {/* Minimalist Jakarta Architectural Skyline Silhouette (far right horizon) */}
        <g
          fill="none"
          stroke="url(#heroSkylineFade)"
          strokeWidth="1"
          opacity="0.7"
        >
          <path d="M 880 330 L 880 278 L 916 278 L 916 330 M 930 330 L 930 248 L 964 248 L 964 330 M 982 330 L 982 214 L 994 214 L 997 176 L 1000 214 L 1012 214 L 1012 330 M 1028 330 L 1028 262 L 1072 262 L 1072 330 M 1088 330 L 1088 232 L 1126 232 L 1126 330 M 1142 330 L 1142 284 L 1188 284 L 1188 330" />
        </g>

        {/* Subtle Route & Viaduct Horizon Lines */}
        <path
          d="M -60 408 C 240 342, 540 426, 860 322 S 1220 250, 1500 288"
          fill="none"
          stroke="rgba(255,255,255,0.08)"
          strokeWidth="1.2"
        />
        <path
          d="M -60 408 C 240 342, 540 426, 860 322 S 1220 250, 1500 288"
          fill="none"
          stroke="#10b981"
          strokeOpacity="0.28"
          strokeWidth="1.2"
          strokeDasharray="10 22"
          className="animate-route-stream"
        />
        <path
          d="M -60 198 C 320 142, 620 230, 960 156 S 1260 112, 1500 132"
          fill="none"
          stroke="rgba(255,255,255,0.06)"
          strokeWidth="1"
          strokeDasharray="5 20"
          className="animate-route-stream-slow"
        />

        {/* Iconic Elevated Rail Viaduct Track (clean horizontal sweep in upper-mid right) */}
        <line
          x1="0"
          y1="330"
          x2="1440"
          y2="330"
          stroke="rgba(255,255,255,0.07)"
          strokeWidth="1"
        />

        {/* Periodic Iconic Mini KRL Commuter Shuttle (~15s cycle: ~5s smooth pass + ~10s calm rest) */}
        {motionEnabled ? (
          <g className="hero-krl-pass">
            {/* Luminous emerald light trail */}
            <rect x="-132" y="328.8" width="132" height="2.4" rx="1.2" fill="url(#heroKrlTrail)" />
            {/* Sleek 2-car mini KRL silhouette */}
            <rect
              x="0"
              y="322"
              width="34"
              height="8"
              rx="2.5"
              fill="#13161b"
              stroke="#34d399"
              strokeWidth="1"
            />
            <rect
              x="37"
              y="322"
              width="38"
              height="8"
              rx="3"
              fill="#13161b"
              stroke="#6ee7b7"
              strokeWidth="1.1"
            />
            {/* Warm cabin window lights */}
            <rect x="6" y="324.5" width="6" height="2.2" rx="0.8" fill="#6ee7b7" opacity="0.8" />
            <rect x="15" y="324.5" width="6" height="2.2" rx="0.8" fill="#6ee7b7" opacity="0.8" />
            <rect x="24" y="324.5" width="6" height="2.2" rx="0.8" fill="#6ee7b7" opacity="0.8" />
            <rect x="43" y="324.5" width="7" height="2.2" rx="0.8" fill="#a7f3d0" opacity="0.9" />
            <rect x="53" y="324.5" width="7" height="2.2" rx="0.8" fill="#a7f3d0" opacity="0.9" />
            {/* Front headlight beam */}
            <polygon points="75,326 102,322 102,331" fill="#34d399" opacity="0.22" />
            <circle cx="74" cy="326" r="1.6" fill="#a7f3d0" />
          </g>
        ) : (
          <g transform="translate(1030, 0)" opacity="0.45">
            <rect x="-70" y="328.8" width="70" height="2" rx="1" fill="url(#heroKrlTrail)" />
            <rect
              x="0"
              y="322"
              width="36"
              height="8"
              rx="2.5"
              fill="#13161b"
              stroke="#34d399"
              strokeWidth="1"
            />
            <rect x="6" y="324.5" width="6" height="2.2" rx="0.8" fill="#6ee7b7" opacity="0.7" />
            <rect x="16" y="324.5" width="6" height="2.2" rx="0.8" fill="#6ee7b7" opacity="0.7" />
          </g>
        )}

        {/* Periodic Weather-Monitoring Drone / Glider Silhouette (~20s staggered cycle: ~5.5s pass + ~14.5s rest) */}
        {motionEnabled && (
          <g className="hero-drone-pass">
            {/* Thin horizon contrail */}
            <line
              x1="14"
              y1="96"
              x2="132"
              y2="96"
              stroke="url(#heroDroneTrail)"
              strokeWidth="1.2"
              strokeLinecap="round"
            />
            {/* Minimal sleek weather-monitor drone/aircraft silhouette facing left */}
            <path
              d="M 0 96 L 14 92 L 24 92 L 19 96 L 24 100 L 14 100 Z"
              fill="#e4e4e7"
              fillOpacity="0.82"
            />
            <line x1="9" y1="88" x2="15" y2="104" stroke="#6ee7b7" strokeWidth="1.2" strokeLinecap="round" />
            {/* Tiny weather telemetry radar ring */}
            <circle cx="7" cy="96" r="2" fill="#34d399" />
            <circle
              cx="7"
              cy="96"
              r="7"
              fill="none"
              stroke="#34d399"
              strokeWidth="0.9"
              strokeOpacity="0.45"
            />
          </g>
        )}
      </svg>

      {/* Subtle Floating Mini 3D Telemetry Compass Badge (top-right horizon edge, non-intrusive) */}
      <div className="mini-3d-stage hidden lg:block absolute top-14 right-10 w-20 h-20 opacity-[0.28]">
        <div className="mini-3d-gyro-outer w-full h-full">
          <svg viewBox="0 0 100 100" className="w-full h-full">
            <circle
              cx="50"
              cy="50"
              r="42"
              fill="none"
              stroke="rgba(16, 185, 129, 0.55)"
              strokeWidth="1"
              strokeDasharray="3 5"
            />
            <circle
              cx="50"
              cy="50"
              r="28"
              fill="none"
              stroke="rgba(255, 255, 255, 0.35)"
              strokeWidth="0.8"
            />
            <polygon points="50,12 54,24 46,24" fill="#34d399" opacity="0.85" />
          </svg>
        </div>
      </div>
    </div>
  )
}
