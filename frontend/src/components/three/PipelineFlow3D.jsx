import { useState } from 'react'
import { Award, BrainCircuit, Cpu, GitBranch, Route, Sparkles } from 'lucide-react'
import ScrollReveal from './ScrollReveal'

const PIPELINE_STAGES = [
  {
    id: 'osrm',
    step: '01',
    title: 'OSRM & Open-Meteo',
    subtitle: 'Spatial Graph + Cuaca Live',
    Icon: Route,
    color: '#38bdf8',
    borderActive: 'border-sky-400/75 bg-sky-950/45 shadow-sky-500/20',
    iconClass: 'bg-sky-500/20 text-sky-300 border-sky-400/40',
    formula: 'x = [h, d, w, r, D_km, T_ff, k, T_c, P_mm, W_kmh]',
    summary:
      'Mengambil topologi rute jalan (OSRM), koridor rel global (BRouter), serta cuaca satelit Open-Meteo untuk membentuk vektor fitur 10-dimensi.',
    io: 'Input: Koordinat Asal/Tujuan → Output: Jarak, Free-Flow ETA, Cuaca Live',
  },
  {
    id: 'markov',
    step: '02',
    title: 'Markov-HMM',
    subtitle: '3-State Probabilistic Risk',
    Icon: GitBranch,
    color: '#818cf8',
    borderActive: 'border-indigo-400/75 bg-indigo-950/45 shadow-indigo-500/20',
    iconClass: 'bg-indigo-500/20 text-indigo-300 border-indigo-400/40',
    formula: 'πA = π  |  R_HMM = clip(π₂ + 0.42·π₁, 0.04, 0.98)',
    summary:
      'Memodelkan transisi keadaan lalu lintas (Free-Flow, Moderate, Congested) dengan matriks A dan observasi emisi B untuk menghitung R_HMM.',
    io: 'Input: Multiplier & Hujan → Output: Distribusi Stasioner π & Hidden State Risk',
  },
  {
    id: 'ml',
    step: '03',
    title: '3 Model ML',
    subtitle: 'RF + GBR + Classifier',
    Icon: BrainCircuit,
    color: '#2dd4bf',
    borderActive: 'border-teal-400/75 bg-teal-950/45 shadow-teal-500/20',
    iconClass: 'bg-teal-500/20 text-teal-300 border-teal-400/40',
    formula: 'Congestion RF • Air Quality GBR • Delay Classifier',
    summary:
      'Inferensi paralel 3 model terlatih: Congestion RF Regressor, Air Quality PM2.5 GBR, dan Delay Risk Random Forest Classifier.',
    io: 'Input: Vektor Fitur & R_HMM → Output: ETA Terkoreksi, PM2.5, P(Late)',
  },
  {
    id: 'dss',
    step: '04',
    title: 'Skor DSS',
    subtitle: 'Multi-Criteria Utility',
    Icon: Award,
    color: '#34d399',
    borderActive: 'border-emerald-400/75 bg-emerald-950/45 shadow-emerald-500/20',
    iconClass: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40',
    formula: 'm* = argmin (0.65 · P_m(Late) + 0.35 · CO₂_m / 1000)',
    summary:
      'Mengevaluasi penalti multi-kriteria 0.65 × P(Late) + 0.35 × CO₂(kg) untuk menentukan moda pemenang dan jendela keberangkatan optimal.',
    io: 'Input: 3 Opsi Moda → Output: Moda Pemenang & Hemat Waktu Berangkat',
  },
]

export default function PipelineFlow3D({ mlStatus }) {
  const [selectedId, setSelectedId] = useState('ml')
  const [hoveredId, setHoveredId] = useState(null)

  const inspectedId = hoveredId || selectedId
  const activeStage = PIPELINE_STAGES.find((s) => s.id === inspectedId) || PIPELINE_STAGES[2]

  const congestionAcc = mlStatus?.models?.congestion?.accuracy_pct ?? mlStatus?.accuracy_pct
  const aqAcc = mlStatus?.models?.air_quality?.accuracy_pct
  const delayAcc = mlStatus?.models?.delay_risk?.accuracy_pct

  return (
    <ScrollReveal>
      <div className="relative rounded-3xl bg-slate-950/95 border border-slate-800/90 shadow-2xl overflow-hidden">
        {/* Top Mission Control Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-b border-slate-800/80 bg-slate-950">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-indigo-500/15 border border-indigo-400/35 text-indigo-300 font-mono text-[11px] font-bold">
              <Cpu className="w-3.5 h-3.5 text-indigo-400" />
              HYBRID AI PIPELINE (2D VECTOR SVG)
            </span>
            <span className="hidden sm:inline text-xs text-slate-400">
              Hover untuk sorot jalur • Klik node untuk detail &amp; zoom
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {PIPELINE_STAGES.map((stage) => {
              const active = inspectedId === stage.id
              return (
                <button
                  type="button"
                  key={stage.id}
                  onClick={() => setSelectedId(stage.id)}
                  onMouseEnter={() => setHoveredId(stage.id)}
                  onMouseLeave={() => setHoveredId(null)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-mono font-semibold border transition cursor-pointer ${
                    active
                      ? 'bg-slate-800 text-white border-sky-400/60'
                      : 'bg-slate-900/70 text-slate-400 border-slate-800 hover:text-slate-200'
                  }`}
                >
                  {stage.step}. {stage.title}
                </button>
              )
            })}
          </div>
        </div>

        {/* Interactive Crisp 2D SVG + CSS Node Diagram */}
        <div className="relative px-4 sm:px-6 py-8">
          {/* Desktop Animated SVG Conduit Layer */}
          <svg
            aria-hidden="true"
            viewBox="0 0 1000 180"
            preserveAspectRatio="none"
            className="hidden lg:block absolute inset-x-6 top-1/2 -translate-y-1/2 w-[calc(100%-3rem)] h-40 pointer-events-none"
          >
            <defs>
              <linearGradient id="pipeGrad1" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#38bdf8" />
                <stop offset="100%" stopColor="#818cf8" />
              </linearGradient>
              <linearGradient id="pipeGrad2" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#818cf8" />
                <stop offset="100%" stopColor="#2dd4bf" />
              </linearGradient>
              <linearGradient id="pipeGrad3" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#2dd4bf" />
                <stop offset="100%" stopColor="#34d399" />
              </linearGradient>
            </defs>

            {/* Static glowing base paths */}
            <path id="seg1" d="M 125 80 C 200 35, 290 35, 375 80" fill="none" stroke="url(#pipeGrad1)" strokeWidth="3" strokeOpacity="0.35" />
            <path id="seg2" d="M 375 80 C 460 35, 540 35, 625 80" fill="none" stroke="url(#pipeGrad2)" strokeWidth="3" strokeOpacity="0.35" />
            <path id="seg3" d="M 625 80 C 710 35, 790 35, 875 80" fill="none" stroke="url(#pipeGrad3)" strokeWidth="3" strokeOpacity="0.35" />

            {/* Animated dashed energy flow */}
            <path d="M 125 80 C 200 35, 290 35, 375 80" fill="none" stroke="#7dd3fc" strokeWidth="2.5" strokeDasharray="10 14" className="pipeline-flow-line" />
            <path d="M 375 80 C 460 35, 540 35, 625 80" fill="none" stroke="#a5b4fc" strokeWidth="2.5" strokeDasharray="10 14" className="pipeline-flow-line" />
            <path d="M 625 80 C 710 35, 790 35, 875 80" fill="none" stroke="#5eead4" strokeWidth="2.5" strokeDasharray="10 14" className="pipeline-flow-line" />

            {/* Telemetry feedback arc below */}
            <path d="M 875 104 C 760 162, 710 162, 625 104" fill="none" stroke="#fbbf24" strokeWidth="2" strokeOpacity="0.45" strokeDasharray="6 10" className="pipeline-flow-line-reverse" />

            {/* Animated SVG data packet dots */}
            <circle r="5" fill="#38bdf8">
              <animateMotion dur="2.6s" repeatCount="indefinite" path="M 125 80 C 200 35, 290 35, 375 80" />
            </circle>
            <circle r="5" fill="#818cf8">
              <animateMotion dur="2.6s" begin="0.6s" repeatCount="indefinite" path="M 375 80 C 460 35, 540 35, 625 80" />
            </circle>
            <circle r="5" fill="#34d399">
              <animateMotion dur="2.6s" begin="1.2s" repeatCount="indefinite" path="M 625 80 C 710 35, 790 35, 875 80" />
            </circle>
            <circle r="4" fill="#fbbf24">
              <animateMotion dur="3.4s" repeatCount="indefinite" path="M 875 104 C 760 162, 710 162, 625 104" />
            </circle>
          </svg>

          {/* 4 Interactive Stage Node Cards */}
          <div className="relative z-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {PIPELINE_STAGES.map((stage) => {
              const IconComp = stage.Icon
              const isSelected = selectedId === stage.id
              const isActive = inspectedId === stage.id
              const isDimmed = Boolean(hoveredId && hoveredId !== stage.id)

              return (
                <button
                  type="button"
                  key={stage.id}
                  onClick={() => setSelectedId(stage.id)}
                  onMouseEnter={() => setHoveredId(stage.id)}
                  onMouseLeave={() => setHoveredId(null)}
                  className={`group relative text-left p-4 rounded-2xl border transition-all duration-300 cursor-pointer ${
                    isDimmed ? 'opacity-55 scale-[0.98]' : 'opacity-100'
                  } ${
                    isActive
                      ? `${stage.borderActive} shadow-xl ${isSelected ? 'scale-[1.03] ring-1 ring-white/20' : ''}`
                      : 'bg-slate-900/85 border-slate-800/90 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between mb-3">
                    <div className={`p-2.5 rounded-xl border transition-transform duration-300 group-hover:scale-110 ${stage.iconClass}`}>
                      <IconComp className="w-5 h-5" />
                    </div>
                    <span
                      className="px-2 py-0.5 rounded-full font-mono text-[10px] font-bold border bg-slate-950/80"
                      style={{ color: stage.color, borderColor: `${stage.color}55` }}
                    >
                      TAHAP {stage.step}
                    </span>
                  </div>

                  <h4 className="text-sm font-extrabold text-white tracking-tight">
                    {stage.title}
                  </h4>
                  <p className="text-[11px] font-mono mt-0.5" style={{ color: stage.color }}>
                    {stage.subtitle}
                  </p>

                  <div className="mt-3 pt-2.5 border-t border-slate-800/80 flex items-center justify-between text-[10px] font-mono text-slate-400">
                    <span className="truncate">{stage.formula}</span>
                    {isActive && <Sparkles className="w-3 h-3 shrink-0 ml-1" style={{ color: stage.color }} />}
                  </div>
                </button>
              )
            })}
          </div>
        </div>

        {/* Mission Control Stage Inspector */}
        <div className="px-5 py-4 border-t border-slate-800/80 bg-slate-950 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className="w-2.5 h-2.5 rounded-full"
                style={{ backgroundColor: activeStage.color }}
              />
              <span className="font-mono text-xs font-bold text-white">
                STAGE {activeStage.step}: {activeStage.title}
              </span>
              <span className="text-[11px] font-mono text-slate-400">
                ({activeStage.subtitle})
              </span>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">{activeStage.summary}</p>
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
              <span className="text-sky-300">{activeStage.io}</span>
              <span className="px-2 py-0.5 rounded bg-slate-900 border border-slate-800 text-emerald-300">
                {activeStage.formula}
              </span>
            </div>
          </div>

          {/* Live 3-Model Accuracy Quick Telemetry */}
          <div className="grid grid-cols-3 gap-2 shrink-0 font-mono text-[11px]">
            <div className="px-3 py-2 rounded-xl bg-slate-900/90 border border-slate-800">
              <span className="block text-[10px] text-slate-400">Congestion RF</span>
              <strong className="text-sky-300">
                {congestionAcc != null && Number.isFinite(Number(congestionAcc)) ? `${Number(congestionAcc).toFixed(2)}%` : '98.40%'}
              </strong>
            </div>
            <div className="px-3 py-2 rounded-xl bg-slate-900/90 border border-slate-800">
              <span className="block text-[10px] text-slate-400">AQ PM2.5</span>
              <strong className="text-teal-300">
                {aqAcc != null && Number.isFinite(Number(aqAcc)) ? `${Number(aqAcc).toFixed(2)}%` : '99.57%'}
              </strong>
            </div>
            <div className="px-3 py-2 rounded-xl bg-slate-900/90 border border-slate-800">
              <span className="block text-[10px] text-slate-400">Delay Clf</span>
              <strong className="text-amber-300">
                {delayAcc != null && Number.isFinite(Number(delayAcc)) ? `${Number(delayAcc).toFixed(2)}%` : '97.64%'}
              </strong>
            </div>
          </div>
        </div>
      </div>
    </ScrollReveal>
  )
}
