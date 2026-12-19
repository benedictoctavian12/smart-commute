import { useMemo, useState } from 'react'
import { SignalLatticeBackdrop } from '../layout/SectionBackdrops'
import ScrollReveal from '../three/ScrollReveal'
import EvaluationSteps from './EvaluationSteps'
import MarkovSection from './MarkovSection'
import HmmSection from './HmmSection'
import { JointLikelihoodCard } from './evaluation'
import { formatFixedMetric, toSafeNumber } from './evaluation/formatters'

function resolveValidPct(value, fallback) {
  if (value === null || value === undefined || value === '') return fallback
  const n = Number(value)
  return Number.isFinite(n) && n > 0 ? n : fallback
}

export default function Methodology() {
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
            : 'Traffic Multiplier',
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
            ? `ROC-AUC ${formatFixedMetric(delayModel.roc_auc, 4)}`
            : 'P(Telat)',
      },
    ]
  }, [sharedMlStatus])

  return (
    <>
      {/* 04. #evaluasi — Evaluasi 3 Model ML */}
      <section
        id="evaluasi"
        className="story-section theme-evaluasi scroll-mt-14 min-h-[85vh] py-24 md:py-36 flex flex-col justify-center overflow-x-clip"
      >
        <SignalLatticeBackdrop />

        <div className="relative z-10 w-full max-w-6xl mx-auto px-4 sm:px-6 space-y-6">
          <ScrollReveal>
            <header className="flex flex-col md:flex-row md:items-end justify-between gap-3">
              <div className="space-y-1.5">
                <p className="font-mono text-[11px] font-medium uppercase tracking-[0.18em] text-emerald-400">
                  04 &bull; Evaluasi Model ML
                </p>
                <h2 className="text-2xl sm:text-3xl font-bold text-zinc-50 tracking-tight">
                  Performa 3 Model Prediksi
                </h2>
              </div>
              <p className="text-xs sm:text-sm text-zinc-400 max-w-md">
                R², MAE/RMSE, ROC-AUC, dan bobot fitur untuk kemacetan, PM2.5, serta risiko telat.
              </p>
            </header>
          </ScrollReveal>

          {/* Compact 3-Model KPI Strip */}
          <ScrollReveal delay={60}>
            <div className="rounded-xl bg-[#13161b] border border-white/10 overflow-hidden grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-white/10">
              {teaserModels.map((model) => (
                <div
                  key={model.tag}
                  className="px-4 py-3.5 sm:px-5 flex items-center justify-between gap-3"
                >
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

          <EvaluationSteps onStatusLoaded={setSharedMlStatus} />
        </div>
      </section>

      {/* 05. #markov — Teori Markov Chain */}
      <section
        id="markov"
        className="story-section theme-markov scroll-mt-14 min-h-[85vh] py-24 md:py-36 flex flex-col justify-center overflow-x-clip"
      >
        <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 space-y-6">
          <ScrollReveal>
            <header className="flex flex-col md:flex-row md:items-end justify-between gap-3">
              <div className="space-y-1.5">
                <p className="font-mono text-[11px] font-medium uppercase tracking-[0.18em] text-emerald-400">
                  05 &bull; Teori Markov Chain
                </p>
                <h2 className="text-2xl sm:text-3xl font-bold text-zinc-50 tracking-tight">
                  Transisi Kondisi Lalu Lintas &amp; Cuaca
                </h2>
              </div>
              <p className="text-xs sm:text-sm text-zinc-400 max-w-md">
                Peluang perubahan kondisi antar jam berangkat hanya bergantung pada status saat ini.
              </p>
            </header>
          </ScrollReveal>

          <MarkovSection />
        </div>
      </section>

      {/* 06. #hmm — Teori Hidden Markov Model */}
      <section
        id="hmm"
        className="story-section theme-hmm scroll-mt-14 min-h-[85vh] py-24 md:py-36 flex flex-col justify-center overflow-x-clip"
      >
        <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 space-y-6">
          <ScrollReveal>
            <header className="flex flex-col md:flex-row md:items-end justify-between gap-3">
              <div className="space-y-1.5">
                <p className="font-mono text-[11px] font-medium uppercase tracking-[0.18em] text-amber-400">
                  06 &bull; Hidden Markov Model
                </p>
                <h2 className="text-2xl sm:text-3xl font-bold text-zinc-50 tracking-tight">
                  Ketidakpastian &amp; Joint Likelihood
                </h2>
              </div>
              <p className="text-xs sm:text-sm text-zinc-400 max-w-md">
                Memetakan kondisi laten (cuaca mikro &amp; kepadatan ruas) ke observasi durasi serta risiko telat.
              </p>
            </header>
          </ScrollReveal>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            <ScrollReveal delay={50} className="lg:col-span-5 flex flex-col">
              <HmmSection />
            </ScrollReveal>
            <ScrollReveal delay={110} className="lg:col-span-7 flex flex-col">
              <JointLikelihoodCard />
            </ScrollReveal>
          </div>
        </div>
      </section>
    </>
  )
}
