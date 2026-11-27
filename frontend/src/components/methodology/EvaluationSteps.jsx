import { useEffect, useState } from 'react'
import { Cpu, Database, RefreshCw, Activity, Clock, Sparkles } from 'lucide-react'
import { fetchMlStatus, triggerMlRetrain } from '../../api/commuteApi'

const FEATURE_LABELS = {
  precipitation_mm: 'Precipitation (mm)',
  is_rush_hour: 'Rush Hour Indicator',
  hour_of_day: 'Hour of Day',
  route_type: 'Route Complexity Proxy',
  free_flow_duration_sec: 'Free-Flow Duration (sec)',
  distance_km: 'Route Distance (km)',
  wind_speed_kmh: 'Wind Speed (km/h)',
  temperature_c: 'Temperature (°C)',
  day_of_week: 'Day of Week',
  is_weekend: 'Weekend Indicator',
}

export default function EvaluationSteps() {
  const [mlStatus, setMlStatus] = useState(null)
  const [loadingStatus, setLoadingStatus] = useState(true)
  const [retraining, setRetraining] = useState(false)
  const [errorMsg, setErrorMsg] = useState(null)

  const loadStatus = async () => {
    setLoadingStatus(true)
    setErrorMsg(null)
    try {
      const data = await fetchMlStatus()
      setMlStatus(data)
    } catch (err) {
      setErrorMsg(err.message || 'Unable to connect to ML engine endpoint.')
    } finally {
      setLoadingStatus(false)
    }
  }

  useEffect(() => {
    let isMounted = true
    fetchMlStatus()
      .then((data) => {
        if (isMounted) setMlStatus(data)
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
  }, [])

  const handleRetrain = async () => {
    if (retraining) return
    setRetraining(true)
    setErrorMsg(null)
    try {
      const updated = await triggerMlRetrain()
      setMlStatus(updated)
    } catch (err) {
      setErrorMsg(err.message || 'Model retraining failed.')
    } finally {
      setRetraining(false)
    }
  }

  const formatTimestamp = (isoStr) => {
    if (!isoStr) return 'N/A'
    try {
      return new Date(isoStr).toLocaleString('en-US', {
        year: 'numeric',
        month: 'short',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      })
    } catch {
      return isoStr
    }
  }

  const featureEntries = mlStatus?.feature_importances
    ? Object.entries(mlStatus.feature_importances)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 6)
    : []

  const accuracyPct = mlStatus?.accuracy_pct ?? mlStatus?.accuracy_percentage ?? 0

  return (
    <div className="space-y-6">
      <div className="p-6 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-4">
        <div className="flex items-center gap-2">
          <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 font-mono text-xs font-bold border border-emerald-500/20">
            KALKULASI
          </span>
          <h3 className="text-lg font-bold text-white">Evaluasi Probabilitas Skenario (Joint Likelihood)</h3>
        </div>
        <p className="text-sm text-slate-300 leading-relaxed">
          Peluang bersama urutan observasi fisik dan urutan status tersembunyi dihitung dengan formulasi rantai:
        </p>
        <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 font-mono text-xs text-emerald-300 overflow-x-auto">
          P(Y; X) = &pi;(X₁) &times; P(Y₁ | X₁) &times; P(X₂ | X₁) &times; P(Y₂ | X₂) &times; P(X₃ | X₂) &times; P(Y₃ | X₃)
        </div>
      </div>

      {/* Live ML Model Training & Evaluation Card */}
      <div className="relative overflow-hidden p-6 rounded-2xl bg-slate-900/70 backdrop-blur-md border border-slate-800 shadow-xl space-y-6">
        <div className="absolute -top-24 -right-24 w-64 h-64 bg-sky-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800/80 pb-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2 py-0.5 rounded bg-sky-500/10 text-sky-400 font-mono text-xs font-bold border border-sky-500/20 flex items-center gap-1.5">
                <Cpu className="w-3.5 h-3.5" />
                LIVE ML ENGINE
              </span>
              <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 font-mono text-[11px] font-semibold border border-emerald-500/20">
                ACTIVE &bull; {mlStatus?.schedule_interval_hours || 24}H AUTO-SYNC
              </span>
            </div>
            <h3 className="text-xl font-bold text-white tracking-tight">
              Model Training &amp; Live Evaluation
            </h3>
            <p className="text-xs text-slate-400">
              Algorithm:{' '}
              <span className="text-slate-200 font-semibold">
                {mlStatus?.model_type || 'Random Forest Regressor'}
              </span>{' '}
              (scikit-learn, 80/20 Train-Test Split)
            </p>
          </div>

          <button
            type="button"
            onClick={handleRetrain}
            disabled={retraining}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 disabled:bg-sky-500/50 text-slate-950 font-bold text-xs tracking-wide transition-all shadow-lg shadow-sky-500/20 cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
          >
            <RefreshCw className={`w-4 h-4 ${retraining ? 'animate-spin' : ''}`} />
            {retraining ? 'Training Random Forest...' : 'Retrain Model Now'}
          </button>
        </div>

        {errorMsg && (
          <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300 flex items-center justify-between gap-3">
            <span>{errorMsg}</span>
            <button
              type="button"
              onClick={loadStatus}
              className="px-2.5 py-1 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 text-rose-200 font-semibold cursor-pointer"
            >
              Retry
            </button>
          </div>
        )}

        {loadingStatus && !mlStatus ? (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 animate-pulse">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="h-24 rounded-xl bg-slate-950/60 border border-slate-800" />
            ))}
          </div>
        ) : (
          mlStatus && (
            <>
              {/* Key Evaluation & Dataset Metric Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 relative z-10">
                <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800/90 space-y-1">
                  <div className="flex items-center justify-between text-[11px] uppercase tracking-wider text-slate-400 font-semibold">
                    <span>Model Accuracy (R²)</span>
                    <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
                  </div>
                  <p className="text-2xl font-black text-emerald-400 font-mono">
                    {Number(accuracyPct).toFixed(2)}%
                  </p>
                  <p className="text-[11px] text-slate-500 font-mono">
                    R² Score: {Number(mlStatus.r2_score).toFixed(4)}
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800/90 space-y-1">
                  <div className="flex items-center justify-between text-[11px] uppercase tracking-wider text-slate-400 font-semibold">
                    <span>Error Metrics</span>
                    <Activity className="w-3.5 h-3.5 text-sky-400" />
                  </div>
                  <p className="text-lg font-bold text-white font-mono">
                    MAE: {Number(mlStatus.mae).toFixed(4)}
                  </p>
                  <p className="text-xs text-sky-300 font-mono">
                    RMSE: {Number(mlStatus.rmse).toFixed(4)}
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800/90 space-y-1">
                  <div className="flex items-center justify-between text-[11px] uppercase tracking-wider text-slate-400 font-semibold">
                    <span>Dataset Size</span>
                    <Database className="w-3.5 h-3.5 text-indigo-400" />
                  </div>
                  <p className="text-2xl font-black text-white font-mono">
                    {Number(mlStatus.total_records || 0).toLocaleString('en-US')}
                  </p>
                  <p className="text-[11px] text-indigo-300 font-mono">
                    +{mlStatus.recent_24h_records || 0} (24h) &bull; +{mlStatus.recent_7d_records || 0} (7d)
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800/90 space-y-1">
                  <div className="flex items-center justify-between text-[11px] uppercase tracking-wider text-slate-400 font-semibold">
                    <span>Last Trained</span>
                    <Clock className="w-3.5 h-3.5 text-amber-400" />
                  </div>
                  <p className="text-xs font-semibold text-slate-200 leading-snug pt-1">
                    {formatTimestamp(mlStatus.last_trained_at)}
                  </p>
                  <p className="text-[11px] text-slate-500 font-mono">
                    Split: {mlStatus.train_samples || 0} train / {mlStatus.test_samples || 0} test
                  </p>
                </div>
              </div>

              {/* Feature Importances Breakdown */}
              {featureEntries.length > 0 && (
                <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800/90 space-y-3 relative z-10">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300">
                      Top Feature Importances (Learned Traffic-Weather Weights)
                    </h4>
                    <span className="text-[11px] font-mono text-slate-500">
                      Normalized Weight (%)
                    </span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {featureEntries.map(([featureKey, weight]) => {
                      const pct = Math.max(0, Math.min(100, Number(weight) * 100))
                      return (
                        <div key={featureKey} className="space-y-1">
                          <div className="flex items-center justify-between text-xs">
                            <span className="text-slate-300 font-medium">
                              {FEATURE_LABELS[featureKey] || featureKey}
                            </span>
                            <span className="font-mono text-sky-400 font-semibold">
                              {pct.toFixed(1)}%
                            </span>
                          </div>
                          <div className="w-full h-2 rounded-full bg-slate-900 overflow-hidden border border-slate-800/80">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-sky-500 to-emerald-400 transition-all duration-500"
                              style={{ width: `${Math.max(3, pct)}%` }}
                            />
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}
            </>
          )
        )}
      </div>
    </div>
  )
}
