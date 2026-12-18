import { useEffect, useRef, useState } from 'react'
import { RefreshCw } from 'lucide-react'
import { fetchMlStatus, triggerMlRetrain } from '../../api/commuteApi'
import { ClassifierModelCard, JointLikelihoodCard, RegressorModelCard } from './evaluation'
import { formatFixedMetric, formatSafeInt, toSafeNumber } from './evaluation/formatters'

export default function EvaluationSteps({ onStatusLoaded, hideSummaryKpis = false }) {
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
      .catch((err) => {
        if (isMounted) setErrorMsg(err.message || 'Unable to connect to ML engine endpoint.')
      })
      .finally(() => {
        if (isMounted) setLoadingStatus(false)
      })
    return () => {
      isMounted = false
    }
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

  const kpis = [
    {
      label: 'Congestion RF Regressor',
      tag: 'Model 01',
      acc: congestionModel?.accuracy_pct ?? congestionModel?.accuracy_percentage,
      sub: `R² ${formatFixedMetric(congestionModel?.r2_score, 4)} • ${formatSafeInt(congestionModel?.total_records ?? congestionModel?.dataset_size).toLocaleString('en-US')} data`,
    },
    {
      label: 'Air Quality PM2.5 GBR',
      tag: 'Model 02',
      acc: aqModel?.accuracy_pct,
      sub: `R² ${formatFixedMetric(aqModel?.r2_score, 4)} • ${formatSafeInt(aqModel?.total_records ?? aqModel?.dataset_size).toLocaleString('en-US')} data`,
    },
    {
      label: 'Delay Risk Classifier',
      tag: 'Model 03',
      acc:
        delayModel?.accuracy_pct ??
        (delayModel?.accuracy != null ? toSafeNumber(delayModel.accuracy, 0) * 100 : undefined),
      sub: `ROC-AUC ${formatFixedMetric(delayModel?.roc_auc, 4)} • ${formatSafeInt(delayModel?.total_records ?? delayModel?.dataset_size).toLocaleString('en-US')} data`,
    },
  ]

  return (
    <div className="space-y-5">
      <div className="rounded-xl bg-[#13161b] border border-white/10 overflow-hidden divide-y divide-white/10">
        {/* Header & Retrain Trigger */}
        <div className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2 text-[11px] text-zinc-400">
              <span className="inline-flex items-center gap-1.5 text-emerald-400 font-medium">
                <span className="relative flex h-1.5 w-1.5 shrink-0">
                  <span className="animate-live-breath absolute inline-flex h-full w-full rounded-full bg-emerald-400" />
                  <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-400" />
                </span>
                3 Model Aktif
              </span>
              <span className="text-zinc-600">&bull;</span>
              <span>Auto-sync tiap {mlStatus?.schedule_interval_hours || 24} jam</span>
            </div>
            <h4 className="text-base font-semibold text-zinc-100 tracking-tight">
              Pelatihan Paralel &amp; Evaluasi Langsung
            </h4>
            <p className="text-xs text-zinc-400">
              Ensemble: Congestion RF Regressor + Air Quality PM2.5 GBR + Delay Risk Classifier
            </p>
          </div>

          <button
            type="button"
            onClick={handleRetrain}
            disabled={retraining}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:bg-emerald-500/40 text-[#0e1013] font-semibold text-xs transition-colors cursor-pointer disabled:cursor-not-allowed whitespace-nowrap self-start sm:self-center"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${retraining ? 'animate-spin' : ''}`} />
            <span>{retraining ? 'Melatih Ulang 3 Model...' : 'Retrain All Models Now'}</span>
          </button>
        </div>

        {errorMsg && (
          <div className="px-4 py-3 bg-amber-500/10 text-xs text-amber-200 flex items-center justify-between gap-3">
            <span>{errorMsg}</span>
            <button
              type="button"
              onClick={loadStatus}
              className="px-2.5 py-1 rounded-md bg-white/10 hover:bg-white/15 text-zinc-100 font-medium cursor-pointer"
            >
              Coba Lagi
            </button>
          </div>
        )}

        {loadingStatus && !mlStatus ? (
          <div className="p-5 grid grid-cols-1 md:grid-cols-3 gap-4 animate-pulse">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-24 rounded-lg bg-white/[0.04]" />
            ))}
          </div>
        ) : (
          <>
            {/* Unified 3-Column KPI Strip (optional when rendered inside Methodology teaser drawer) */}
            {!hideSummaryKpis && (
              <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-white/10">
                {kpis.map((kpi) => {
                  const pctNum = toSafeNumber(kpi.acc, 0)
                  return (
                    <div key={kpi.tag} className="p-4 sm:p-5 space-y-2">
                      <div className="flex items-center justify-between text-[11px] text-zinc-500">
                        <span>{kpi.tag}</span>
                        <span className="text-emerald-400 font-medium">Aktif</span>
                      </div>
                      <p className="text-xs font-medium text-zinc-200">{kpi.label}</p>
                      <p className="text-2xl font-semibold text-zinc-50 tabular-nums tracking-tight">
                        {pctNum.toFixed(2)}%
                      </p>
                      <div className="h-1 rounded-full bg-white/[0.06] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-emerald-500 transition-all duration-700"
                          style={{ width: `${Math.max(8, Math.min(100, pctNum))}%` }}
                        />
                      </div>
                      <p className="text-[11px] text-zinc-500 font-mono">{kpi.sub}</p>
                    </div>
                  )
                })}
              </div>
            )}

            {/* Detailed Model Evaluations */}
            <div className="p-4 sm:p-5 space-y-4 bg-[#0e1013]/50">
              <RegressorModelCard
                title="Congestion RF Regressor"
                badgeText="MODEL #1 • TRAFFIC MULTIPLIER"
                modelData={congestionModel}
                unitLabel="x"
              />
              <RegressorModelCard
                title="Air Quality PM2.5 Regressor"
                badgeText="MODEL #2 • OPEN-METEO AQ"
                modelData={aqModel}
                unitLabel="µg/m³"
              />
              <ClassifierModelCard
                title="Delay Risk Classifier"
                badgeText="MODEL #3 • LATE PROBABILITY"
                modelData={delayModel}
              />
            </div>
          </>
        )}
      </div>

      <JointLikelihoodCard />
    </div>
  )
}
