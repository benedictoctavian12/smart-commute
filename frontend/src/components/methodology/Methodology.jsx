import { useMemo, useState } from 'react'
import {
  SignalLatticeBackdrop,
  SubtleTransitBackdrop,
} from '../layout/SectionBackdrops'
import SectionHeader from '../layout/SectionHeader'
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
      {/* 04. #evaluasi — Evaluasi 3 Model ML (Clip/Wipe Reveal + Chart Draw) */}
      <section
        id="evaluasi"
        className="story-section snap-start scroll-mt-16 min-h-[92vh] py-24 md:py-32 flex flex-col justify-center overflow-x-clip"
      >
        <SignalLatticeBackdrop />

        <div className="relative z-10 w-full max-w-6xl mx-auto px-4 sm:px-6 space-y-6">
          <ScrollReveal variant="clip-wipe">
            <SectionHeader
              chapter="04"
              kicker="Evaluasi Model ML"
              title="Evaluasi 3 Model"
              subtitle="Metrik R², MAE/RMSE, ROC-AUC, dan bobot fitur untuk kemacetan, PM2.5, serta risiko telat."
              tone="emerald"
            />
          </ScrollReveal>

          <ScrollReveal variant="clip-wipe" delay={70}>
            <div className="rounded-xl bg-[#13161b]/95 border border-white/10 overflow-hidden grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-white/10">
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

      {/* 05. #markov — Teori Markov Chain (Horizontal Slide-Swap) */}
      <section
        id="markov"
        className="story-section snap-start scroll-mt-16 min-h-[92vh] py-24 md:py-32 flex flex-col justify-center overflow-x-clip"
      >
        <SubtleTransitBackdrop tone="amber" />

        <div className="relative z-10 w-full max-w-6xl mx-auto px-4 sm:px-6 space-y-6">
          <ScrollReveal variant="rise">
            <SectionHeader
              chapter="05"
              kicker="Teori Markov Chain"
              title="Transisi Lalu Lintas"
              subtitle="Peluang perubahan kondisi antar jam berangkat hanya bergantung pada status saat ini."
              tone="amber"
            />
          </ScrollReveal>

          <MarkovSection />
        </div>
      </section>

      {/* 06. #hmm — Teori Hidden Markov Model (Depth Zoom) */}
      <section
        id="hmm"
        className="story-section snap-start scroll-mt-16 min-h-[92vh] py-24 md:py-32 flex flex-col justify-center overflow-x-clip"
      >
        <SubtleTransitBackdrop tone="indigo" />

        <div className="relative z-10 w-full max-w-6xl mx-auto px-4 sm:px-6 space-y-6">
          <ScrollReveal variant="depth-zoom">
            <SectionHeader
              chapter="06"
              kicker="Hidden Markov Model"
              title="Ketidakpastian & Likelihood"
              subtitle="Memetakan kondisi laten (cuaca mikro & kepadatan ruas) ke observasi durasi serta risiko telat."
              tone="indigo"
            />
          </ScrollReveal>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            <ScrollReveal variant="depth-zoom" delay={60} className="lg:col-span-5 flex flex-col">
              <HmmSection />
            </ScrollReveal>
            <ScrollReveal variant="depth-zoom" delay={120} className="lg:col-span-7 flex flex-col">
              <JointLikelihoodCard />
            </ScrollReveal>
          </div>
        </div>
      </section>
    </>
  )
}
