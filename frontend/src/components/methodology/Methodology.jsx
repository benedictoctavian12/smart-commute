import React, { Suspense, useState } from 'react'
import { Radar } from 'lucide-react'
import MarkovSection from './MarkovSection'
import HmmSection from './HmmSection'
import EvaluationSteps from './EvaluationSteps'

const PipelineFlow3D = React.lazy(() => import('../three/PipelineFlow3D'))

export default function Methodology() {
  const [sharedMlStatus, setSharedMlStatus] = useState(null)

  return (
    <div className="w-full max-w-6xl mx-auto px-4 py-8 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-sky-500/10 border border-sky-500/25 text-sky-300 font-mono text-[11px] font-bold mb-2">
            <Radar className="w-3.5 h-3.5 text-sky-400" />
            AI MISSION CONTROL &amp; ARCHITECTURE
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Metodologi Kecerdasan Buatan &amp; Probabilitas
          </h2>
          <p className="text-sm text-slate-400 mt-1.5">
            Aliran komputasi real-time dan landasan teori matematis engine Smart Commute DSS.
          </p>
        </div>
      </div>

      {/* 3D Interactive Neural & Pipeline Flow */}
      <Suspense
        fallback={
          <div className="h-[340px] rounded-3xl bg-slate-950/80 border border-slate-800 animate-pulse flex items-center justify-center text-xs font-mono text-slate-400">
            Memuat Pipeline 3D Hybrid AI...
          </div>
        }
      >
        <PipelineFlow3D mlStatus={sharedMlStatus} />
      </Suspense>

      <div className="space-y-6">
        <MarkovSection />
        <HmmSection />
        <EvaluationSteps onStatusLoaded={setSharedMlStatus} />
      </div>
    </div>
  )
}
