import { useMemo, useState } from 'react'
import { BarChart3, GitBranch, Network } from 'lucide-react'
import PipelineFlow3D from '../three/PipelineFlow3D'
import ScrollReveal from '../three/ScrollReveal'
import MarkovSection from './MarkovSection'
import HmmSection from './HmmSection'
import EvaluationSteps from './EvaluationSteps'
import { JointLikelihoodCard } from './evaluation'
import { formatFixedMetric, toSafeNumber } from './evaluation/formatters'

const TABS = [
  { id: 'evaluasi', label: 'Evaluasi ML', Icon: BarChart3 },
  { id: 'probabilitas', label: 'Markov & HMM', Icon: Network },
  { id: 'pipeline', label: 'Alur Pipeline', Icon: GitBranch },
]

function resolveValidPct(value, fallback) {
  if (value === null || value === undefined || value === '') return fallback
  const n = Number(value)
  return Number.isFinite(n) && n > 0 ? n : fallback
}

export default function Methodology() {
  const [activeTab, setActiveTab] = useState('evaluasi')
  const [sharedMlStatus, setSharedMlStatus] = useState(null)

  const teaserModels = useMemo(() => {
    const congestionModel =
      sharedMlStatus?.models?.congestion || sharedMlStatus?.congestion_model || sharedMlStatus
    const aqModel = sharedMlStatus?.models?.air_quality || sharedMlStatus?.air_quality_model
    const delayModel = sharedMlStatus?.models?.delay_risk || sharedMlStatus?.delay_risk_model

    const congestionAcc = resolveValidPct(
      congestionModel?.accuracy_pct ?? congestionModel?.accuracy_percentage,
      98.27
    )
    const aqAcc = resolveValidPct(aqModel?.accuracy_pct, 99.55)
    const delayAcc = resolveValidPct(
      delayModel?.accuracy_pct ??
        (delayModel?.accuracy != null ? toSafeNumber(delayModel.accuracy, 0) * 100 : null),
      97.36
    )

    return [
      {
        tag: 'M01',
        name: 'Congestion RF',
        acc: congestionAcc,
        metric:
          congestionModel?.r2_score != null
            ? `R² ${formatFixedMetric(congestionModel.r2_score, 4)}`
            : 'Traffic Mult',
      },
      {
        tag: 'M02',
        name: 'PM2.5 GBR',
        acc: aqAcc,
        metric:
          aqModel?.r2_score != null
            ? `R² ${formatFixedMetric(aqModel.r2_score, 4)}`
            : 'Open-Meteo AQ',
      },
      {
        tag: 'M03',
        name: 'Delay Risk Clf',
        acc: delayAcc,
        metric:
          delayModel?.roc_auc != null
            ? `AUC ${formatFixedMetric(delayModel.roc_auc, 4)}`
            : 'P(Telat)',
      },
    ]
  }, [sharedMlStatus])

  const activeTabIdx = Math.max(
    0,
    TABS.findIndex((t) => t.id === activeTab)
  )

  return (
    <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 space-y-6">
      {/* Crisp Editorial Header */}
      <ScrollReveal>
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1">
            <p className="font-mono text-[11px] font-medium uppercase tracking-[0.18em] text-emerald-400">
              Cara Kerja &amp; Evaluasi
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold text-zinc-50 tracking-tight">
              Grafik Performa &amp; Model Probabilitas
            </h2>
          </div>

          {/* Clean 3-Tab Progressive Disclosure Switcher */}
          <div
            role="tablist"
            aria-label="Bagian Evaluasi Sistem"
            className="relative grid grid-cols-3 p-1 rounded-xl bg-[#13161b] border border-white/10 w-full md:w-[372px] shrink-0"
          >
            <div
              aria-hidden="true"
              className="tab-indicator-ease pointer-events-none absolute top-1 bottom-1 left-1 w-[calc((100%-8px)/3)] rounded-lg bg-emerald-500/15 border border-emerald-500/35"
              style={{ transform: `translate3d(${activeTabIdx * 100}%, 0, 0)` }}
            />
            {TABS.map((tab) => {
              const IconComp = tab.Icon
              const isSelected = tab.id === activeTab
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setActiveTab(tab.id)}
                  className={`relative z-10 inline-flex items-center justify-center gap-1.5 py-2 px-2 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
                    isSelected ? 'text-emerald-300' : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  <IconComp className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{tab.label}</span>
                </button>
              )
            })}
          </div>
        </div>
      </ScrollReveal>

      {/* Compact Always-Visible 3-Model KPI Strip */}
      <ScrollReveal delay={40}>
        <div className="rounded-xl bg-[#13161b] border border-white/10 overflow-hidden grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-white/10">
          {teaserModels.map((model) => (
            <div key={model.tag} className="px-4 py-3.5 sm:px-5 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <span className="font-mono text-[10px] text-zinc-500 block">{model.tag}</span>
                <span className="text-sm font-semibold text-zinc-100 truncate block">
                  {model.name}
                </span>
                <span className="font-mono text-[11px] text-zinc-400 block mt-0.5">
                  {model.metric}
                </span>
              </div>
              <span className="font-mono text-xl sm:text-2xl font-bold text-emerald-400 tabular-nums shrink-0">
                {model.acc.toFixed(1)}%
              </span>
            </div>
          ))}
        </div>
      </ScrollReveal>

      {/* Active Tab Body (Generous Breathing Room, Zero Vertical Overload) */}
      <div className="space-y-6">
        {activeTab === 'evaluasi' && (
          <EvaluationSteps onStatusLoaded={setSharedMlStatus} />
        )}

        {activeTab === 'probabilitas' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <MarkovSection />
              <HmmSection />
            </div>
            <JointLikelihoodCard />
          </div>
        )}

        {activeTab === 'pipeline' && (
          <div className="space-y-6">
            <PipelineFlow3D mlStatus={sharedMlStatus} />
            <JointLikelihoodCard />
          </div>
        )}
      </div>
    </div>
  )
}
