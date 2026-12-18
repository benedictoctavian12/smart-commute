import FeatureImportanceList from './FeatureImportanceList'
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

  return (
    <div className="rounded-xl bg-[#13161b] border border-white/10 overflow-hidden divide-y divide-white/10">
      <div className="px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
            <span className="text-emerald-400 font-medium">{badgeText}</span>
            {modelData.artifact && (
              <span className="px-1.5 py-0.5 rounded bg-white/[0.04] text-zinc-400 border border-white/10">
                {modelData.artifact}
              </span>
            )}
          </div>
          <h5 className="text-sm font-semibold text-zinc-100 mt-1">{title}</h5>
        </div>
        <p className="text-xs text-zinc-400">
          {modelData.model_type || 'ML Regressor'} &bull; 80/20 Split
        </p>
      </div>

      {/* Unified Horizontal Metric Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-white/10">
        <div className="p-3.5 space-y-0.5">
          <span className="text-[10px] uppercase tracking-wider text-zinc-500">Akurasi R²</span>
          <p className="text-lg font-semibold text-emerald-400 tabular-nums">
            {formatFixedMetric(accuracyPct, 2)}%
          </p>
          <p className="text-[11px] text-zinc-500 font-mono">
            R² {formatFixedMetric(r2Score, 4)}
          </p>
        </div>

        <div className="p-3.5 space-y-0.5">
          <span className="text-[10px] uppercase tracking-wider text-zinc-500">Error Metrics</span>
          <p className="text-sm font-semibold text-zinc-100 font-mono">
            MAE {formatFixedMetric(mae, 4)} {unitLabel}
          </p>
          <p className="text-[11px] text-zinc-400 font-mono">
            RMSE {formatFixedMetric(rmse, 4)} {unitLabel}
          </p>
        </div>

        <div className="p-3.5 space-y-0.5">
          <span className="text-[10px] uppercase tracking-wider text-zinc-500">Ukuran Dataset</span>
          <p className="text-lg font-semibold text-zinc-100 tabular-nums">
            {totalRecords.toLocaleString('en-US')}
          </p>
          <p className="text-[11px] text-zinc-500 font-mono">
            {hasRecentGrowth
              ? `+${recent24h.toLocaleString('en-US')} (24j) • +${recent7d.toLocaleString('en-US')} (7h)`
              : '90-Day Window'}
          </p>
        </div>

        <div className="p-3.5 space-y-0.5">
          <span className="text-[10px] uppercase tracking-wider text-zinc-500">Terakhir Dilatih</span>
          <p className="text-xs font-medium text-zinc-200 leading-snug pt-0.5">
            {formatTimestamp(modelData.last_trained_at)}
          </p>
          <p className="text-[11px] text-zinc-500 font-mono">
            {trainSamples.toLocaleString('en-US')} / {testSamples.toLocaleString('en-US')}
          </p>
        </div>
      </div>

      <FeatureImportanceList importances={modelData.feature_importances} />
    </div>
  )
}
