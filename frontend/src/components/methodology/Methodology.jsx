import { useMemo, useState } from 'react'
import { ChevronDown, Database, SlidersHorizontal } from 'lucide-react'
import PipelineFlow3D from '../three/PipelineFlow3D'
import ScrollReveal from '../three/ScrollReveal'
import MarkovSection from './MarkovSection'
import HmmSection from './HmmSection'
import EvaluationSteps from './EvaluationSteps'
import { formatFixedMetric, formatSafeInt, toSafeNumber } from './evaluation/formatters'

function resolveValidPct(value, fallback) {
  if (value === null || value === undefined || value === '') return fallback
  const n = Number(value)
  return Number.isFinite(n) && n > 0 ? n : fallback
}

export default function Methodology() {
  const [isOpen, setIsOpen] = useState(false)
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

    const congestionCount = formatSafeInt(
      congestionModel?.total_records ?? congestionModel?.dataset_size,
      0
    )
    const aqCount = formatSafeInt(aqModel?.total_records ?? aqModel?.dataset_size, 0)
    const delayCount = formatSafeInt(delayModel?.total_records ?? delayModel?.dataset_size, 0)

    return [
      {
        tag: 'Model 01',
        name: 'Congestion RF Regressor',
        acc: congestionAcc,
        meta:
          congestionModel?.r2_score != null
            ? `R² ${formatFixedMetric(congestionModel.r2_score, 4)} • ${congestionCount.toLocaleString('en-US')} data`
            : 'Traffic multiplier & kepadatan rute',
      },
      {
        tag: 'Model 02',
        name: 'Air Quality PM2.5 GBR',
        acc: aqAcc,
        meta:
          aqModel?.r2_score != null
            ? `R² ${formatFixedMetric(aqModel.r2_score, 4)} • ${aqCount.toLocaleString('en-US')} data`
            : 'Paparan PM2.5 & koreksi Open-Meteo',
      },
      {
        tag: 'Model 03',
        name: 'Delay Risk Classifier',
        acc: delayAcc,
        meta:
          delayModel?.roc_auc != null
            ? `ROC-AUC ${formatFixedMetric(delayModel.roc_auc, 4)} • ${delayCount.toLocaleString('en-US')} data`
            : 'Kalibrasi probabilitas terlambat',
      },
    ]
  }, [sharedMlStatus])

  const datasetRecords = useMemo(() => {
    const c =
      sharedMlStatus?.models?.congestion?.total_records ??
      sharedMlStatus?.models?.congestion?.dataset_size ??
      sharedMlStatus?.dataset_size
    const n = formatSafeInt(c, 0)
    return n > 0 ? `${n.toLocaleString('en-US')} rekaman aktif` : 'Dataset koridor aktif'
  }, [sharedMlStatus])

  const syncInterval = sharedMlStatus?.schedule_interval_hours || 24

  return (
    <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 space-y-6">
      {/* Lightweight Surface Summary */}
      <ScrollReveal>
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
      </ScrollReveal>

      {/* Technical Accordion / Drawer with Always-Visible Teaser Preview Strip */}
      <ScrollReveal delay={70}>
        <div className="rounded-xl bg-[#13161b]/95 border border-white/10 overflow-hidden backdrop-blur-[2px]">
          {/* Interactive Surface Header + 3-Model Teaser Strip */}
          <button
            type="button"
            aria-expanded={isOpen}
            onClick={() => setIsOpen((prev) => !prev)}
            className="group w-full text-left cursor-pointer focus:outline-none focus-visible:bg-white/[0.03] divide-y divide-white/10"
          >
            {/* Row 1: Title & Live Ensemble Status */}
            <div className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 group-hover:bg-white/[0.02] transition-colors">
              <div className="flex items-start sm:items-center gap-3.5 min-w-0">
                <div className="w-9 h-9 rounded-lg bg-white/[0.04] border border-white/10 flex items-center justify-center text-emerald-400 shrink-0 mt-0.5 sm:mt-0 transition-transform duration-200 group-hover:scale-105">
                  <SlidersHorizontal className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm sm:text-base font-semibold text-zinc-100 tracking-tight">
                    Cara Kerja Sistem &amp; Evaluasi Model (Teknis)
                  </h3>
                  <p className="text-xs text-zinc-400 mt-0.5">
                    Ringkasan performa 3 model ML aktif, pipeline inferensi, retrain langsung, serta probabilitas Markov &amp; HMM.
                  </p>
                </div>
              </div>

              <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-md bg-emerald-500/[0.08] border border-emerald-500/25 text-[11px] font-medium text-emerald-300 self-start sm:self-center shrink-0">
                <span className="relative flex h-1.5 w-1.5 shrink-0">
                  <span className="animate-live-breath absolute inline-flex h-full w-full rounded-full bg-emerald-400" />
                  <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-400" />
                </span>
                <span>3 Model Aktif</span>
              </div>
            </div>

            {/* Row 2: Always-Visible 3-Model Accuracy Teaser Strip */}
            <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-white/10 bg-[#101318]/80 group-hover:bg-[#101318] transition-colors">
              {teaserModels.map((model) => (
                <div key={model.tag} className="px-5 py-3.5 space-y-1.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-mono text-zinc-500">{model.tag}</span>
                    <span className="text-emerald-400/90 font-medium">Aktif</span>
                  </div>
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-xs font-medium text-zinc-200 truncate">
                      {model.name}
                    </span>
                    <span className="text-lg sm:text-xl font-semibold text-zinc-50 tabular-nums tracking-tight shrink-0">
                      {model.acc.toFixed(2)}%
                    </span>
                  </div>
                  <div className="h-1 rounded-full bg-white/[0.06] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-emerald-500/85 transition-all duration-700"
                      style={{ width: `${Math.max(8, Math.min(100, model.acc))}%` }}
                    />
                  </div>
                  <p className="text-[11px] text-zinc-500 font-mono truncate">{model.meta}</p>
                </div>
              ))}
            </div>

            {/* Row 3: Dataset Status & Expand/Collapse Cue */}
            <div className="px-5 py-3 bg-[#13161b] flex flex-wrap items-center justify-between gap-3 group-hover:bg-white/[0.02] transition-colors">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-zinc-400">
                <span className="inline-flex items-center gap-1.5 text-zinc-300">
                  <Database className="w-3.5 h-3.5 text-emerald-400/80" />
                  <span>{datasetRecords}</span>
                </span>
                <span className="text-zinc-600">&bull;</span>
                <span>Auto-sync tiap {syncInterval} jam</span>
                <span className="hidden sm:inline text-zinc-600">&bull;</span>
                <span className="hidden sm:inline text-zinc-500">
                  Feature importance, diagram pipeline &amp; teori Markov/HMM
                </span>
              </div>

              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-300 group-hover:text-emerald-200 transition-colors shrink-0">
                <span>
                  {isOpen
                    ? 'Tutup detail teknis & evaluasi'
                    : 'Lihat detail teknis & evaluasi'}
                </span>
                <ChevronDown
                  className={`w-4 h-4 transition-transform duration-300 ${
                    isOpen ? 'rotate-180 text-emerald-400' : 'text-emerald-400/80'
                  }`}
                />
              </span>
            </div>
          </button>

          {/* Smooth Expand/Collapse Technical Drawer */}
          <div className="disclosure-grid" data-open={isOpen ? 'true' : 'false'}>
            <div className="disclosure-inner">
              <div className="border-t border-white/10 p-4 sm:p-6 space-y-8 bg-[#0e1013]/75">
                {/* 1. Evaluasi Model, Feature Importance & Retrain */}
                <EvaluationSteps
                  onStatusLoaded={setSharedMlStatus}
                  hideSummaryKpis
                />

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
      </ScrollReveal>
    </div>
  )
}
