import { useState } from 'react'
import { ChevronDown, SlidersHorizontal } from 'lucide-react'
import PipelineFlow3D from '../three/PipelineFlow3D'
import MarkovSection from './MarkovSection'
import HmmSection from './HmmSection'
import EvaluationSteps from './EvaluationSteps'

export default function Methodology() {
  const [isOpen, setIsOpen] = useState(false)
  const [sharedMlStatus, setSharedMlStatus] = useState(null)

  return (
    <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 space-y-6">
      {/* Lightweight Surface Summary */}
      <div className="space-y-1.5 max-w-2xl">
        <p className="text-xs font-medium uppercase tracking-[0.16em] text-emerald-400">
          Transparansi Sistem
        </p>
        <h2 className="text-2xl sm:text-3xl font-semibold text-zinc-50 tracking-tight">
          Bagaimana rekomendasi dihitung
        </h2>
        <p className="text-sm text-zinc-400 leading-relaxed">
          Estimasi menggabungkan kondisi jalur aktual, prakiraan cuaca, dan model prediktif untuk
          menilai waktu tempuh, risiko keterlambatan, serta jejak emisi setiap moda.
        </p>
      </div>

      {/* Technical Accordion / Drawer (Closed by Default) */}
      <div className="rounded-xl bg-[#13161b] border border-white/10 overflow-hidden">
        <button
          type="button"
          aria-expanded={isOpen}
          onClick={() => setIsOpen((prev) => !prev)}
          className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left hover:bg-white/[0.025] transition-colors cursor-pointer focus:outline-none focus-visible:bg-white/[0.04]"
        >
          <div className="flex items-start sm:items-center gap-3.5 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-white/[0.04] border border-white/10 flex items-center justify-center text-emerald-400 shrink-0 mt-0.5 sm:mt-0">
              <SlidersHorizontal className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-semibold text-zinc-100 tracking-tight">
                Cara Kerja Sistem &amp; Evaluasi Model (Teknis)
              </h3>
              <p className="text-xs text-zinc-400 mt-0.5">
                Metrik evaluasi 3 model ML, tombol retrain, diagram alur pipeline, serta formulasi probabilitas Markov &amp; HMM.
              </p>
            </div>
          </div>

          <div className="inline-flex items-center gap-2 text-xs font-medium text-zinc-300 shrink-0">
            <span className="hidden sm:inline text-zinc-400">
              {isOpen ? 'Tutup' : 'Lihat detail'}
            </span>
            <ChevronDown
              className={`w-4 h-4 text-zinc-400 transition-transform duration-300 ${
                isOpen ? 'rotate-180 text-emerald-400' : ''
              }`}
            />
          </div>
        </button>

        {/* Smooth Expand/Collapse Technical Drawer */}
        <div className="disclosure-grid" data-open={isOpen ? 'true' : 'false'}>
          <div className="disclosure-inner">
            <div className="border-t border-white/10 p-4 sm:p-6 space-y-8 bg-[#0e1013]/60">
              {/* 1. Evaluasi Model & Retrain */}
              <EvaluationSteps onStatusLoaded={setSharedMlStatus} />

              {/* 2. Alur Pipeline */}
              <PipelineFlow3D mlStatus={sharedMlStatus} />

              {/* 3. Teori Probabilitas Markov & HMM */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <MarkovSection />
                <HmmSection />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
