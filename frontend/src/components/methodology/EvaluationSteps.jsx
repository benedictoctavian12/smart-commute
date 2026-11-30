import { useEffect, useState } from 'react'
import { Cpu, RefreshCw } from 'lucide-react'
import { fetchMlStatus, triggerMlRetrain } from '../../api/commuteApi'
import { ClassifierModelCard, JointLikelihoodCard, RegressorModelCard } from './evaluation'

export default function EvaluationSteps() {
  const [mlStatus, setMlStatus] = useState(null)
  const [loadingStatus, setLoadingStatus] = useState(true)
  const [retraining, setRetraining] = useState(false)
  const [errorMsg, setErrorMsg] = useState(null)

  const loadStatus = async () => {
    setLoadingStatus(true)
    setErrorMsg(null)
    try {
      setMlStatus(await fetchMlStatus())
    } catch (err) {
      setErrorMsg(err.message || 'Unable to connect to ML engine endpoint.')
    } finally {
      setLoadingStatus(false)
    }
  }

  useEffect(() => {
    let isMounted = true
    fetchMlStatus()
      .then((data) => { if (isMounted) setMlStatus(data) })
      .catch((err) => { if (isMounted) setErrorMsg(err.message || 'Unable to connect to ML engine endpoint.') })
      .finally(() => { if (isMounted) setLoadingStatus(false) })
    return () => { isMounted = false }
  }, [])

  const handleRetrain = async () => {
    if (retraining) return
    setRetraining(true)
    setErrorMsg(null)
    try {
      setMlStatus(await triggerMlRetrain())
    } catch (err) {
      setErrorMsg(err.message || 'Multi-model retraining failed.')
    } finally {
      setRetraining(false)
    }
  }

  const congestionModel = mlStatus?.models?.congestion || mlStatus?.congestion_model || mlStatus
  const aqModel = mlStatus?.models?.air_quality || mlStatus?.air_quality_model
  const delayModel = mlStatus?.models?.delay_risk || mlStatus?.delay_risk_model

  return (
    <div className="space-y-6">
      <JointLikelihoodCard />
      <div className="relative overflow-hidden p-6 rounded-2xl bg-slate-900/70 backdrop-blur-md border border-slate-800 shadow-xl space-y-6">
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
            <RegressorModelCard title="Congestion RF Regressor" badgeText="MODEL #1 • TRAFFIC MULTIPLIER" accentColor="sky" modelData={congestionModel} unitLabel="x" />
            <RegressorModelCard title="Air Quality PM2.5 Regressor" badgeText="MODEL #2 • OPEN-METEO AQ" accentColor="teal" modelData={aqModel} unitLabel="µg/m³" />
            <ClassifierModelCard title="Delay Risk Classifier" badgeText="MODEL #3 • LATE PROBABILITY" modelData={delayModel} />
          </div>
        )}
      </div>
    </div>
  )
}
