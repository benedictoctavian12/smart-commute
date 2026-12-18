import { useEffect, useRef, useState } from 'react'
import { Activity, Cpu, RefreshCw, Sparkles } from 'lucide-react'
import { fetchMlStatus, triggerMlRetrain } from '../../api/commuteApi'
import TiltCard3D from '../three/TiltCard3D'
import { ClassifierModelCard, JointLikelihoodCard, RegressorModelCard } from './evaluation'
import { formatFixedMetric, formatSafeInt, toSafeNumber } from './evaluation/formatters'

export default function EvaluationSteps({ onStatusLoaded }) {
  const [mlStatus, setMlStatus] = useState(null)
  const [loadingStatus, setLoadingStatus] = useState(true)
  const [retraining, setRetraining] = useState(false)
  const [errorMsg, setErrorMsg] = useState(null)
  const isMountedRef = useRef(true)

  useEffect(() => {
    isMountedRef.current = true
    return () => {
      isMountedRef.current = false
    }
  }, [])

  const loadStatus = async () => {
    setLoadingStatus(true)
    setErrorMsg(null)
    try {
      const data = await fetchMlStatus()
      if (!isMountedRef.current) return
      setMlStatus(data)
      if (onStatusLoaded) onStatusLoaded(data)
    } catch (err) {
      if (isMountedRef.current) {
        setErrorMsg(err.message || 'Unable to connect to ML engine endpoint.')
      }
    } finally {
      if (isMountedRef.current) {
        setLoadingStatus(false)
      }
    }
  }

  useEffect(() => {
    let isMounted = true
    fetchMlStatus()
      .then((data) => {
        if (isMounted) {
          setMlStatus(data)
          if (onStatusLoaded) onStatusLoaded(data)
        }
      })
      .catch((err) => { if (isMounted) setErrorMsg(err.message || 'Unable to connect to ML engine endpoint.') })
      .finally(() => { if (isMounted) setLoadingStatus(false) })
    return () => { isMounted = false }
  }, [onStatusLoaded])

  const handleRetrain = async () => {
    if (retraining) return
    setRetraining(true)
    setErrorMsg(null)
    try {
      const data = await triggerMlRetrain()
      if (!isMountedRef.current) return
      setMlStatus(data)
      if (onStatusLoaded) onStatusLoaded(data)
    } catch (err) {
      if (isMountedRef.current) {
        setErrorMsg(err.message || 'Multi-model retraining failed.')
      }
    } finally {
      if (isMountedRef.current) {
        setRetraining(false)
      }
    }
  }

  const congestionModel = mlStatus?.models?.congestion || mlStatus?.congestion_model || mlStatus
  const aqModel = mlStatus?.models?.air_quality || mlStatus?.air_quality_model
  const delayModel = mlStatus?.models?.delay_risk || mlStatus?.delay_risk_model

  return (
    <div className="space-y-6">
      <div className="relative overflow-hidden p-6 rounded-2xl bg-slate-900/95 border border-slate-800 shadow-xl space-y-6">
        <div className="absolute -top-24 -right-24 w-64 h-64 bg-sky-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800/80 pb-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2 py-0.5 rounded bg-sky-500/10 text-sky-400 font-mono text-xs font-bold border border-sky-500/20 flex items-center gap-1.5">
                <Cpu className="w-3.5 h-3.5" /> MULTI-MODEL HYBRID AI PIPELINE
              </span>
              <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 font-mono text-[11px] font-semibold border border-emerald-500/20">
                3 MODELS ACTIVE &bull; {mlStatus?.schedule_interval_hours || 24}H AUTO-SYNC
              </span>
            </div>
            <h3 className="text-xl font-bold text-white tracking-tight">Parallel Model Training &amp; Live Evaluation</h3>
            <p className="text-xs text-slate-400">Ensemble Architecture: Congestion RF Regressor + Air Quality PM2.5 GBR + Delay Risk Classifier</p>
          </div>
          <button
            type="button"
            onClick={handleRetrain}
            disabled={retraining}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 disabled:bg-sky-500/50 text-slate-950 font-bold text-xs tracking-wide transition-all shadow-lg shadow-sky-500/20 cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
          >
            <RefreshCw className={`w-4 h-4 ${retraining ? 'animate-spin' : ''}`} />
            {retraining ? 'Retraining All 3 Models...' : 'Retrain All Models Now'}
          </button>
        </div>

        {errorMsg && (
          <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300 flex items-center justify-between gap-3">
            <span>{errorMsg}</span>
            <button type="button" onClick={loadStatus} className="px-2.5 py-1 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 text-rose-200 font-semibold cursor-pointer">Retry</button>
          </div>
        )}

        {loadingStatus && !mlStatus ? (
          <div className="grid grid-cols-1 gap-4 animate-pulse">
            {[1, 2, 3].map((n) => <div key={n} className="h-40 rounded-xl bg-slate-950/60 border border-slate-800" />)}
          </div>
        ) : (
          <div className="space-y-5 relative z-10">
            {/* 3D Mission Control Accuracy Summary Strip */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
              {[
                {
                  label: 'Congestion RF Regressor',
                  tag: 'MODEL #01',
                  acc: congestionModel?.accuracy_pct ?? congestionModel?.accuracy_percentage,
                  sub: `R² ${formatFixedMetric(congestionModel?.r2_score, 4)} • ${formatSafeInt(congestionModel?.total_records ?? congestionModel?.dataset_size).toLocaleString('en-US')} rows`,
                  glow: 'rgba(56, 189, 248, 0.25)',
                  border: 'border-sky-500/30',
                  accentText: 'text-sky-300',
                  bar: 'from-sky-400 to-emerald-400',
                },
                {
                  label: 'Air Quality PM2.5 GBR',
                  tag: 'MODEL #02',
                  acc: aqModel?.accuracy_pct,
                  sub: `R² ${formatFixedMetric(aqModel?.r2_score, 4)} • ${formatSafeInt(aqModel?.total_records ?? aqModel?.dataset_size).toLocaleString('en-US')} rows`,
                  glow: 'rgba(45, 212, 191, 0.25)',
                  border: 'border-teal-500/30',
                  accentText: 'text-teal-300',
                  bar: 'from-teal-400 to-emerald-400',
                },
                {
                  label: 'Delay Risk Classifier',
                  tag: 'MODEL #03',
                  acc: delayModel?.accuracy_pct ?? (delayModel?.accuracy != null ? toSafeNumber(delayModel.accuracy, 0) * 100 : undefined),
                  sub: `ROC-AUC ${formatFixedMetric(delayModel?.roc_auc, 4)} • ${formatSafeInt(delayModel?.total_records ?? delayModel?.dataset_size).toLocaleString('en-US')} rows`,
                  glow: 'rgba(251, 191, 36, 0.25)',
                  border: 'border-amber-500/30',
                  accentText: 'text-amber-300',
                  bar: 'from-amber-400 to-rose-400',
                },
              ].map((kpi) => {
                const pctNum = toSafeNumber(kpi.acc, 0)
                return (
                  <TiltCard3D
                    key={kpi.tag}
                    glowColor={kpi.glow}
                    maxTilt={8}
                    className={`p-4 rounded-2xl bg-slate-950/85 border ${kpi.border} shadow-xl backdrop-blur-md`}
                  >
                    <div className="flex items-center justify-between text-[10px] font-mono text-slate-400" style={{ transform: 'translateZ(14px)' }}>
                      <span className={`font-bold ${kpi.accentText}`}>{kpi.tag}</span>
                      <span className="inline-flex items-center gap-1 text-emerald-400">
                        <Activity className="w-3 h-3" /> LIVE
                      </span>
                    </div>
                    <p className="text-xs font-semibold text-slate-200 mt-1" style={{ transform: 'translateZ(16px)' }}>
                      {kpi.label}
                    </p>
                    <div className="flex items-baseline justify-between mt-2" style={{ transform: 'translateZ(26px)' }}>
                      <span className="text-3xl font-black text-emerald-400 font-mono tracking-tight">
                        {pctNum.toFixed(2)}%
                      </span>
                      <Sparkles className="w-4 h-4 text-emerald-400/80" />
                    </div>
                    <div className="mt-2.5 h-1.5 rounded-full bg-slate-900 overflow-hidden border border-slate-800" style={{ transform: 'translateZ(12px)' }}>
                      <div
                        className={`h-full rounded-full bg-gradient-to-r ${kpi.bar} transition-all duration-700`}
                        style={{ width: `${Math.max(8, Math.min(100, pctNum))}%` }}
                      />
                    </div>
                    <p className="mt-2 text-[11px] font-mono text-slate-400" style={{ transform: 'translateZ(12px)' }}>
                      {kpi.sub}
                    </p>
                  </TiltCard3D>
                )
              })}
            </div>

            <RegressorModelCard title="Congestion RF Regressor" badgeText="MODEL #1 • TRAFFIC MULTIPLIER" accentColor="sky" modelData={congestionModel} unitLabel="x" />
            <RegressorModelCard title="Air Quality PM2.5 Regressor" badgeText="MODEL #2 • OPEN-METEO AQ" accentColor="teal" modelData={aqModel} unitLabel="µg/m³" />
            <ClassifierModelCard title="Delay Risk Classifier" badgeText="MODEL #3 • LATE PROBABILITY" modelData={delayModel} />
          </div>
        )}
      </div>
      <JointLikelihoodCard />
    </div>
  )
}
