import FeatureImportanceList from './FeatureImportanceList'
import { DatasetSplitSvg, DualRateBarsSvg, RadialMetricGauge } from './SvgMetricsCharts'
import { formatFixedMetric, formatSafeInt, formatTimestamp, toSafeNumber } from './formatters'

export default function ClassifierModelCard({ title, badgeText, modelData }) {
  if (!modelData) return null

  const accuracyPct = toSafeNumber(
    modelData.accuracy_pct ?? toSafeNumber(modelData.accuracy, 0) * 100,
    0
  )
  const precisionPct = toSafeNumber(modelData.precision, 0) * 100
  const recallPct = toSafeNumber(modelData.recall, 0) * 100
  const rocAuc = toSafeNumber(modelData.roc_auc, 0)
  const totalRecords = formatSafeInt(modelData.total_records ?? modelData.dataset_size, 0)
  const trainSamples = formatSafeInt(modelData.train_samples, 0)
  const testSamples = formatSafeInt(modelData.test_samples, 0)

  return (
    <div className="rounded-xl bg-[#13161b] border border-white/10 overflow-hidden divide-y divide-white/10">
      {/* Compact Header */}
      <div className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-[#101318]">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <span className="font-mono text-[10.5px] font-medium text-amber-400">
            {badgeText}
          </span>
          <span className="text-zinc-600">&bull;</span>
          <h5 className="text-sm font-semibold text-zinc-100 truncate">{title}</h5>
        </div>

        <div className="flex items-center gap-2 text-[11px] font-mono text-zinc-400 shrink-0">
          {modelData.artifact && (
            <span className="px-1.5 py-0.5 rounded bg-white/[0.04] text-zinc-300 border border-white/10">
              {modelData.artifact}
            </span>
          )}
          <span className="hidden md:inline text-zinc-500">predict_proba</span>
        </div>
      </div>

      {/* Visual SVG Evaluation Strip: Dual Radial Gauges (Accuracy & ROC-AUC) + Precision/Recall + Split */}
      <div className="grid grid-cols-1 md:grid-cols-12 divide-y md:divide-y-0 md:divide-x divide-white/10">
        <div className="md:col-span-4 p-4 flex items-center justify-around gap-3 bg-[#0e1013]/40">
          <RadialMetricGauge
            valuePct={accuracyPct}
            displayValue={`${formatFixedMetric(accuracyPct, 1)}%`}
            subLabel="ACC"
            label="Accuracy"
            tone="emerald"
            size={84}
          />
          <RadialMetricGauge
            valuePct={rocAuc * 100}
            displayValue={formatFixedMetric(rocAuc, 3)}
            subLabel="AUC"
            label="ROC-AUC"
            tone="amber"
            size={84}
          />
        </div>

        <div className="md:col-span-4 p-4 flex flex-col justify-center">
          <DualRateBarsSvg precisionPct={precisionPct} recallPct={recallPct} />
        </div>

        <div className="md:col-span-4 p-4 flex flex-col justify-center">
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
  )
}
