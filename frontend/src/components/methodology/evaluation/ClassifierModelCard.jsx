import { useMemo, useState } from 'react'
import { ChevronDown } from 'lucide-react'
import FeatureImportanceList from './FeatureImportanceList'
import {
  DatasetSplitSvg,
  DualRateBarsSvg,
  RadialMetricGauge,
  SmoothAreaLineChartSvg,
} from './SvgMetricsCharts'
import { formatFixedMetric, formatSafeInt, formatTimestamp, toSafeNumber } from './formatters'

function buildRocCurvePoints(rocAuc) {
  const auc = Math.max(0.55, Math.min(0.998, toSafeNumber(rocAuc, 0.96)))
  // Power curve TPR = FPR^alpha where AUC = 1 / (1 + alpha) => alpha = (1 - AUC) / AUC
  const alpha = Math.max(0.02, (1 - auc) / auc)
  const fprs = [0, 0.05, 0.12, 0.22, 0.36, 0.52, 0.72, 1.0]
  return fprs.map((fpr) => ({
    label: `FPR ${fpr.toFixed(2)}`,
    value: Number((Math.pow(fpr, alpha) * 100).toFixed(1)),
  }))
}

export default function ClassifierModelCard({
  title,
  badgeText,
  modelData,
  defaultOpen = false,
}) {
  const [isOpen, setIsOpen] = useState(defaultOpen)
  const rocAuc = toSafeNumber(modelData?.roc_auc, 0)
  const rocPoints = useMemo(() => buildRocCurvePoints(rocAuc), [rocAuc])

  if (!modelData) return null

  const accuracyPct = toSafeNumber(
    modelData.accuracy_pct ?? toSafeNumber(modelData.accuracy, 0) * 100,
    0
  )
  const precisionPct = toSafeNumber(modelData.precision, 0) * 100
  const recallPct = toSafeNumber(modelData.recall, 0) * 100
  const totalRecords = formatSafeInt(modelData.total_records ?? modelData.dataset_size, 0)
  const trainSamples = formatSafeInt(modelData.train_samples, 0)
  const testSamples = formatSafeInt(modelData.test_samples, 0)

  return (
    <div className="rounded-xl bg-[#13161b] border border-white/10 overflow-hidden">
      {/* Compact Clickable Summary Header */}
      <button
        type="button"
        aria-expanded={isOpen}
        onClick={() => setIsOpen((prev) => !prev)}
        className="w-full text-left px-4 py-3.5 bg-[#101318] hover:bg-white/[0.02] transition-colors flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 cursor-pointer focus:outline-none"
      >
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <span className="font-mono text-[10.5px] font-medium text-amber-400 shrink-0">
            {badgeText}
          </span>
          <span className="text-zinc-600">&bull;</span>
          <h5 className="text-sm font-semibold text-zinc-100 truncate">{title}</h5>
        </div>

        <div className="flex items-center gap-3 shrink-0 font-mono text-xs tabular-nums">
          <span className="text-amber-300 font-semibold">AUC {formatFixedMetric(rocAuc, 3)}</span>
          <span className="hidden sm:inline text-emerald-300">
            {formatFixedMetric(accuracyPct, 1)}%
          </span>
          <ChevronDown
            className={`w-4 h-4 transition-transform duration-200 ${
              isOpen ? 'rotate-180 text-amber-400' : 'text-zinc-500'
            }`}
          />
        </div>
      </button>

      {/* Expandable Visual Evaluation Suite with Smooth Area ROC Curve */}
      <div className="disclosure-grid" data-open={isOpen ? 'true' : 'false'}>
        <div className="disclosure-inner">
          <div className="border-t border-white/10 divide-y divide-white/10">
            <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-white/10">
              <div className="lg:col-span-5 p-4 bg-[#0e1013]/45">
                <SmoothAreaLineChartSvg
                  points={rocPoints}
                  title={`ROC Curve (AUC ${formatFixedMetric(rocAuc, 4)})`}
                  valueSuffix="%"
                  tone="amber"
                  maxY={100}
                  showDiagonalBaseline
                  yTicks={[0, 50, 100]}
                />
              </div>

              <div className="lg:col-span-3 p-4 flex items-center justify-center bg-[#0e1013]/25">
                <RadialMetricGauge
                  valuePct={accuracyPct}
                  displayValue={`${formatFixedMetric(accuracyPct, 1)}%`}
                  subLabel={`AUC ${formatFixedMetric(rocAuc, 3)}`}
                  label="Accuracy"
                  tone="amber"
                  size={88}
                />
              </div>

              <div className="lg:col-span-4 p-4 flex flex-col justify-center gap-4">
                <DualRateBarsSvg precisionPct={precisionPct} recallPct={recallPct} />
                <DatasetSplitSvg
                  totalRecords={totalRecords}
                  trainSamples={trainSamples}
                  testSamples={testSamples}
                  subtitle={`Dilatih ${formatTimestamp(modelData.last_trained_at)}`}
                />
              </div>
            </div>

            <FeatureImportanceList importances={modelData.feature_importances} barTone="amber" />
          </div>
        </div>
      </div>
    </div>
  )
}
