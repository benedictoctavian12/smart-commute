import React, { Suspense, useState } from 'react'
import { Orbit, Pause, Play } from 'lucide-react'
import SystemStatusBar from './SystemStatusBar'
import WelcomeHero from './WelcomeHero'
import ModuleGrid from './ModuleGrid'

const HeroCityScene = React.lazy(() => import('../three/HeroCityScene'))

export default function Home({ onStart, onNavigateMethodology }) {
  const [paused3D, setPaused3D] = useState(false)

  return (
    <div className="relative min-h-[calc(100vh-4.5rem)] w-full overflow-hidden select-none">
      {/* Interactive 3D Low-Poly Jakarta Skyline & Transit Background */}
      <Suspense
        fallback={
          <div className="absolute inset-0 bg-gradient-to-b from-slate-950 via-slate-950 to-slate-900" />
        }
      >
        <HeroCityScene paused={paused3D} />
      </Suspense>

      {/* High-contrast readability scrim so hero text & cards remain razor-sharp */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-slate-950/75 via-slate-950/45 to-slate-950/92"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[560px] h-[300px] bg-sky-500/12 blur-[130px] rounded-full"
      />

      {/* Foreground Content */}
      <div className="relative z-10 min-h-[calc(100vh-4.5rem)] flex flex-col justify-between px-4 sm:px-6 py-6 sm:py-8 max-w-6xl mx-auto">
        <div className="space-y-3">
          <SystemStatusBar />
          <div className="flex items-center justify-end">
            <button
              type="button"
              onClick={() => setPaused3D((prev) => !prev)}
              className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-950/75 hover:bg-slate-900 border border-slate-800/90 text-[11px] font-mono text-slate-300 backdrop-blur-md transition cursor-pointer"
              title={paused3D ? 'Lanjutkan animasi 3D' : 'Jeda animasi 3D'}
            >
              <Orbit className="w-3.5 h-3.5 text-sky-400" />
              <span>3D Jakarta Skyline</span>
              {paused3D ? (
                <Play className="w-3 h-3 text-emerald-400" />
              ) : (
                <Pause className="w-3 h-3 text-slate-400" />
              )}
            </button>
          </div>
        </div>

        <WelcomeHero onStart={onStart} />

        <ModuleGrid onStart={onStart} onNavigateMethodology={onNavigateMethodology} />
      </div>
    </div>
  )
}
