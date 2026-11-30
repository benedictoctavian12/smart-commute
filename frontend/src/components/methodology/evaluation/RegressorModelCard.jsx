import React from 'react'
import { Activity, Clock, Database, Sparkles } from 'lucide-react'
import FeatureImportanceList, { formatTimestamp } from './FeatureImportanceList'

export default function RegressorModelCard({
  title,
  badgeText,
  accentColor = 'sky',
  modelData,
  unitLabel = '',
}) {
  if (!modelData) return null

  const accuracyPct = modelData.accuracy_pct ?? modelData.accuracy_percentage ?? 0
  const badgeClasses =
    accentColor === 'teal'
      ? 'bg-teal-500/10 text-teal-400 border-teal-500/20'
      : 'bg-sky-500/10 text-sky-400 border-sky-500/20'
  const barGradient =
    accentColor === 'teal' ? 'from-teal-500 to-emerald-400' : 'from-sky-500 to-emerald-400'

  return (
    <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 shadow-lg space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800/80 pb-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className={`px-2 py-0.5 rounded font-mono text-[11px] font-bold border ${badgeClasses}`}>
              {badgeText}
            </span>
            {modelData.artifact && (
              <span className="px-2 py-0.5 rounded bg-slate-950 text-slate-400 font-mono text-[11px] border border-slate-800">
                {modelData.artifact}
              </span>
            )}
          </div>
          <h4 className="text-lg font-bold text-white mt-1">{title}</h4>
          <p className="text-xs text-slate-400">
            Algorithm: <span className="text-slate-200 font-semibold">{modelData.model_type}</span> (80/20 Train-Test Split)
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800/90 space-y-1">
          <div className="flex items-center justify-between text-[11px] uppercase tracking-wider text-slate-400 font-semibold">
            <span>R² Accuracy</span>
            <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
          </div>
          <p className="text-2xl font-black text-emerald-400 font-mono">{Number(accuracyPct).toFixed(2)}%</p>
          <p className="text-[11px] text-slate-500 font-mono">R² Score: {Number(modelData.r2_score || 0).toFixed(4)}</p>
        </div>

        <div className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800/90 space-y-1">
          <div className="flex items-center justify-between text-[11px] uppercase tracking-wider text-slate-400 font-semibold">
            <span>Error Metrics</span>
            <Activity className="w-3.5 h-3.5 text-sky-400" />
          </div>
          <p className="text-base font-bold text-white font-mono">
            MAE: {Number(modelData.mae || 0).toFixed(4)} {unitLabel}
          </p>
          <p className="text-xs text-sky-300 font-mono">
            RMSE: {Number(modelData.rmse || 0).toFixed(4)} {unitLabel}
          </p>
        </div>

        <div className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800/90 space-y-1">
          <div className="flex items-center justify-between text-[11px] uppercase tracking-wider text-slate-400 font-semibold">
            <span>Dataset Size</span>
            <Database className="w-3.5 h-3.5 text-indigo-400" />
          </div>
          <p className="text-2xl font-black text-white font-mono">
            {Number(modelData.total_records || 0).toLocaleString('en-US')}
          </p>
          <p className="text-[11px] text-indigo-300 font-mono">
            {modelData.recent_24h_records !== undefined
              ? `+${modelData.recent_24h_records} (24h) • +${modelData.recent_7d_records || 0} (7d)`
              : '90-Day Historical Window'}
          </p>
        </div>

        <div className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800/90 space-y-1">
          <div className="flex items-center justify-between text-[11px] uppercase tracking-wider text-slate-400 font-semibold">
            <span>Last Trained</span>
            <Clock className="w-3.5 h-3.5 text-amber-400" />
          </div>
          <p className="text-xs font-semibold text-slate-200 leading-snug pt-0.5">
            {formatTimestamp(modelData.last_trained_at)}
          </p>
          <p className="text-[11px] text-slate-500 font-mono">
            Split: {modelData.train_samples || 0} train / {modelData.test_samples || 0} test
          </p>
        </div>
      </div>

      <FeatureImportanceList importances={modelData.feature_importances} barGradient={barGradient} />
    </div>
  )
}
