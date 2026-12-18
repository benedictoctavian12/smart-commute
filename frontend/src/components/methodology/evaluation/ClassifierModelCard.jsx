import { Clock, Database, ShieldCheck, Target } from 'lucide-react'
import ScrollReveal from '../../three/ScrollReveal'
import TiltCard3D from '../../three/TiltCard3D'
import FeatureImportanceList from './FeatureImportanceList'
import { formatFixedMetric, formatSafeInt, formatTimestamp, toSafeNumber } from './formatters'

export default function ClassifierModelCard({ title, badgeText, modelData }) {
  if (!modelData) return null

  const accuracyPct = toSafeNumber(
    modelData.accuracy_pct ?? (toSafeNumber(modelData.accuracy, 0) * 100),
    0
  )
  const precisionPct = toSafeNumber(modelData.precision, 0) * 100
  const recallPct = toSafeNumber(modelData.recall, 0) * 100
  const rocAuc = toSafeNumber(modelData.roc_auc, 0)
  const totalRecords = formatSafeInt(modelData.total_records ?? modelData.dataset_size, 0)
  const trainSamples = formatSafeInt(modelData.train_samples, 0)
  const testSamples = formatSafeInt(modelData.test_samples, 0)

  return (
    <ScrollReveal>
      <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 shadow-lg space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800/80 pb-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2 py-0.5 rounded bg-amber-500/10 text-amber-400 font-mono text-[11px] font-bold border border-amber-500/20">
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
            Algorithm: <span className="text-slate-200 font-semibold">{modelData.model_type || 'ML Classifier'}</span> (Calibrated <code className="text-amber-300">predict_proba</code>, 80/20 Split)
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <TiltCard3D maxTilt={6} glowColor="rgba(52, 211, 153, 0.22)" className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800/90 space-y-1">
          <div className="flex items-center justify-between text-[11px] uppercase tracking-wider text-slate-400 font-semibold" style={{ transform: 'translateZ(10px)' }}>
            <span>Accuracy &amp; ROC-AUC</span>
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
          </div>
          <p className="text-2xl font-black text-emerald-400 font-mono" style={{ transform: 'translateZ(20px)' }}>{formatFixedMetric(accuracyPct, 2)}%</p>
          <p className="text-[11px] text-amber-300 font-mono" style={{ transform: 'translateZ(10px)' }}>ROC-AUC: {formatFixedMetric(rocAuc, 4)}</p>
        </TiltCard3D>

        <TiltCard3D maxTilt={6} glowColor="rgba(251, 191, 36, 0.2)" className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800/90 space-y-1">
          <div className="flex items-center justify-between text-[11px] uppercase tracking-wider text-slate-400 font-semibold" style={{ transform: 'translateZ(10px)' }}>
            <span>Precision &amp; Recall</span>
            <Target className="w-3.5 h-3.5 text-amber-400" />
          </div>
          <p className="text-base font-bold text-white font-mono" style={{ transform: 'translateZ(18px)' }}>
            Precision: {formatFixedMetric(precisionPct, 2)}%
          </p>
          <p className="text-xs text-sky-300 font-mono" style={{ transform: 'translateZ(12px)' }}>
            Recall: {formatFixedMetric(recallPct, 2)}%
          </p>
        </TiltCard3D>

        <TiltCard3D maxTilt={6} glowColor="rgba(129, 140, 248, 0.2)" className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800/90 space-y-1">
          <div className="flex items-center justify-between text-[11px] uppercase tracking-wider text-slate-400 font-semibold" style={{ transform: 'translateZ(10px)' }}>
            <span>Dataset Size</span>
            <Database className="w-3.5 h-3.5 text-indigo-400" />
          </div>
          <p className="text-2xl font-black text-white font-mono" style={{ transform: 'translateZ(20px)' }}>
            {totalRecords.toLocaleString('en-US')}
          </p>
          <p className="text-[11px] text-indigo-300 font-mono" style={{ transform: 'translateZ(10px)' }}>Binary Late Classification</p>
        </TiltCard3D>

        <TiltCard3D maxTilt={6} glowColor="rgba(251, 191, 36, 0.2)" className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800/90 space-y-1">
          <div className="flex items-center justify-between text-[11px] uppercase tracking-wider text-slate-400 font-semibold" style={{ transform: 'translateZ(10px)' }}>
            <span>Last Trained</span>
            <Clock className="w-3.5 h-3.5 text-amber-400" />
          </div>
          <p className="text-xs font-semibold text-slate-200 leading-snug pt-0.5" style={{ transform: 'translateZ(14px)' }}>
            {formatTimestamp(modelData.last_trained_at)}
          </p>
          <p className="text-[11px] text-slate-400 font-mono" style={{ transform: 'translateZ(10px)' }}>
            Split: {trainSamples.toLocaleString('en-US')} train / {testSamples.toLocaleString('en-US')} test
          </p>
        </TiltCard3D>
      </div>

      <FeatureImportanceList
        importances={modelData.feature_importances}
        barGradient="from-amber-500 to-rose-400"
      />
      </div>
    </ScrollReveal>
  )
}
