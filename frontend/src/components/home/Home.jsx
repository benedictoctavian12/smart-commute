import React, { Suspense, useState } from 'react'
import { Box, Pause, Play, Square, Zap } from 'lucide-react'
import { useLiteMode } from '../three/use3DPerformance'
import SystemStatusBar from './SystemStatusBar'
import WelcomeHero from './WelcomeHero'
import ModuleGrid from './ModuleGrid'

const HeroCityScene = React.lazy(() => import('../three/HeroCityScene'))

function UrbanNightSvgBackdrop() {
  return (
    <div aria-hidden="true" className="absolute inset-0 overflow-hidden pointer-events-none">
      {/* Perspective CSS Horizon Grid */}
      <div
        className="absolute inset-0 opacity-30"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(56,189,248,0.16) 1px, transparent 1px), linear-gradient(to bottom, rgba(56,189,248,0.16) 1px, transparent 1px)',
          backgroundSize: '52px 52px',
          transform: 'perspective(760px) rotateX(62deg) translateY(18%) scale(1.35)',
          transformOrigin: 'center bottom',
        }}
      />

      {/* Crisp Zero-VRAM Inline SVG Skyline & Transit Silhouette */}
      <svg
        viewBox="0 0 1440 360"
        preserveAspectRatio="none"
        className="absolute bottom-0 left-0 w-full h-[46%] opacity-45"
      >
        <defs>
          <linearGradient id="skylineGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0ea5e9" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#020617" stopOpacity="0.95" />
          </linearGradient>
        </defs>
        <path
          d="M0,360 L0,250 L45,250 L45,210 L90,210 L90,265 L140,265 L140,170 L185,170 L185,235 L235,235 L235,140 L285,140 L285,245 L345,245 L345,190 L405,190 L405,260 L470,260 L470,130 L515,130 L515,245 L590,245 L590,200 L640,200 L640,265 L706,265 L714,75 L720,50 L726,75 L734,265 L805,265 L805,180 L860,180 L860,245 L915,245 L915,145 L970,145 L970,235 L1035,235 L1035,195 L1095,195 L1095,255 L1160,255 L1160,155 L1215,155 L1215,240 L1275,240 L1275,205 L1340,205 L1340,265 L1390,265 L1390,220 L1440,220 L1440,360 Z"
          fill="url(#skylineGrad)"
        />
        <path
          d="M0,295 Q360,255 720,285 T1440,265"
          fill="none"
          stroke="#34d399"
          strokeOpacity="0.45"
          strokeWidth="2.5"
          strokeDasharray="10 12"
        />
        <path
          d="M0,320 Q420,305 760,315 T1440,298"
          fill="none"
          stroke="#38bdf8"
          strokeOpacity="0.38"
          strokeWidth="2"
        />
      </svg>
    </div>
  )
}

export default function Home({ onStart, onNavigateMethodology }) {
  const { liteMode, setLiteMode } = useLiteMode()
  const [paused3D, setPaused3D] = useState(false)

  return (
    <div className="relative min-h-[calc(100vh-4.5rem)] w-full overflow-x-clip select-none">
      {/* Default: Zero-VRAM 2D/SVG Skyline; Optional: Lightweight 3D WebGL only when Lite Mode is off */}
      {liteMode ? (
        <UrbanNightSvgBackdrop />
      ) : (
        <Suspense fallback={<UrbanNightSvgBackdrop />}>
          <HeroCityScene paused={paused3D} />
        </Suspense>
      )}

      {/* High-contrast readability scrim */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-slate-950/70 via-slate-950/40 to-slate-950/92"
      />

      {/* Foreground Content */}
      <div className="relative z-10 min-h-[calc(100vh-4.5rem)] flex flex-col justify-between px-4 sm:px-6 py-6 sm:py-8 max-w-6xl mx-auto">
        <div className="space-y-3">
          <SystemStatusBar />
          <div className="flex flex-wrap items-center justify-end gap-2">
            {liteMode ? (
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-950/85 border border-emerald-500/35 text-[11px] font-mono text-emerald-300">
                <Zap className="w-3.5 h-3.5 text-emerald-400" />
                <span>Latar 2D Hemat RAM</span>
                <button
                  type="button"
                  onClick={() => {
                    setPaused3D(false)
                    setLiteMode(false)
                  }}
                  className="ml-1 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-sky-500/20 hover:bg-sky-500/30 text-sky-300 border border-sky-400/40 transition cursor-pointer"
                >
                  <Box className="w-3 h-3" />
                  Aktifkan 3D
                </button>
              </div>
            ) : (
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-950/85 border border-sky-500/40 text-[11px] font-mono text-slate-200">
                <Box className="w-3.5 h-3.5 text-sky-400" />
                <span>WebGL 3D Aktif</span>
                <button
                  type="button"
                  onClick={() => setPaused3D((prev) => !prev)}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-200 transition cursor-pointer"
                  title={paused3D ? 'Lanjutkan animasi 3D' : 'Jeda animasi 3D'}
                >
                  {paused3D ? (
                    <>
                      <Play className="w-3 h-3 text-emerald-400" />
                      <span>Play</span>
                    </>
                  ) : (
                    <>
                      <Pause className="w-3 h-3 text-amber-300" />
                      <span>Pause</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPaused3D(false)
                    setLiteMode(true)
                  }}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/35 transition cursor-pointer"
                  title="Matikan WebGL & kembali ke Mode Lite hemat RAM"
                >
                  <Square className="w-2.5 h-2.5 fill-current" />
                  <span>Stop 3D</span>
                </button>
              </div>
            )}
          </div>
        </div>

        <WelcomeHero onStart={onStart} />

        <ModuleGrid onStart={onStart} onNavigateMethodology={onNavigateMethodology} />
      </div>
    </div>
  )
}
