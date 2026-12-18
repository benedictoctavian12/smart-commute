import FeatureImportanceList from './FeatureImportanceList'
import { DatasetSplitSvg, ErrorComparisonSvg, RadialMetricGauge } from './SvgMetricsCharts'
import { formatFixedMetric, formatSafeInt, formatTimestamp, toSafeNumber } from './formatters'

export default function RegressorModelCard({
  title,
  badgeText,
  modelData,
  unitLabel = '',
}) {
  if (!modelData) return null

  const accuracyPct = toSafeNumber(modelData.accuracy_pct ?? modelData.accuracy_percentage, 0)
  const r2Score = toSafeNumber(modelData.r2_score, 0)
  const mae = toSafeNumber(modelData.mae, 0)
  const rmse = toSafeNumber(modelData.rmse, 0)
  const totalRecords = formatSafeInt(modelData.total_records ?? modelData.dataset_size, 0)
  const recent24h = formatSafeInt(modelData.recent_24h_records, 0)
  const recent7d = formatSafeInt(modelData.recent_7d_records, 0)
  const hasRecentGrowth = modelData.recent_24h_records != null || modelData.recent_7d_records != null
  const trainSamples = formatSafeInt(modelData.train_samples, 0)
  const testSamples = formatSafeInt(modelData.test_samples, 0)

  const growthSubtitle = hasRecentGrowth
    ? `+${recent24h.toLocaleString('en-US')} (24j) • +${recent7d.toLocaleString('en-US')} (7h)`
    : `Dilatih ${formatTimestamp(modelData.last_trained_at)}`

  return (
    <div className="rounded-xl bg-[#13161b] border border-white/10 overflow-hidden divide-y divide-white/10">
      {/* Compact Header */}
      <div className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-[#101318]">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <span className="font-mono text-[10.5px] font-medium text-emerald-400">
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
          <span className="hidden md:inline text-zinc-500">
            {modelData.model_type || 'ML Regressor'}
          </span>
        </div>
      </div>

      {/* Visual SVG Evaluation Strip: Radial R² Gauge + Error Bar Chart + Dataset Split */}
      <div className="grid grid-cols-1 md:grid-cols-12 divide-y md:divide-y-0 md:divide-x divide-white/10">
        <div className="md:col-span-3 p-4 flex items-center justify-center bg-[#0e1013]/40">
          <RadialMetricGauge
            valuePct={accuracyPct > 0 ? accuracyPct : r2Score * 100}
            displayValue={`${formatFixedMetric(accuracyPct, 1)}%`}
            subLabel={`R² ${formatFixedMetric(r2Score, 3)}`}
            label="Akurasi R²"
            tone="emerald"
            size={92}
          />
        </div>

        <div className="md:col-span-5 p-4 flex flex-col justify-center">
          <ErrorComparisonSvg mae={mae} rmse={rmse} unitLabel={unitLabel} />
        </div>

        <div className="md:col-span-4 p-4 flex flex-col justify-center">
          <DatasetSplitSvg
            totalRecords={totalRecords}
            trainSamples={trainSamples}
            testSamples={testSamples}
            subtitle={growthSubtitle}
          />
        </div>
      </div>

      <FeatureImportanceList importances={modelData.feature_importances} barTone="emerald" />
    </div>
  )
}
