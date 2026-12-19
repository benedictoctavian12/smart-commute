import { useEffect, useMemo, useRef, useState } from 'react'
import { fetchMlStatus } from '../../api/commuteApi'
import ScrollReveal from '../three/ScrollReveal'
import { ClassifierModelCard, RegressorModelCard } from './evaluation'
import { FactorRadarChartSvg, SmoothAreaLineChartSvg } from './evaluation/SvgMetricsCharts'
import { SHORT_FEATURE_LABELS, toSafeNumber } from './evaluation/formatters'

const HOURLY_RISK_TREND = [
  { label: '05:00', value: 14 },
  { label: '06:00', value: 32 },
  { label: '07:00', value: 68 },
  { label: '08:00', value: 76 },
  { label: '09:00', value: 48 },
  { label: '11:00', value: 24 },
  { label: '13:00', value: 29 },
  { label: '15:00', value: 38 },
  { label: '17:00', value: 72 },
  { label: '18:00', value: 81 },
  { label: '19:00', value: 54 },
  { label: '21:00', value: 21 },
]

export default function EvaluationSteps({ onStatusLoaded }) {
  const [mlStatus, setMlStatus] = useState(null)
  const [loadingStatus, setLoadingStatus] = useState(true)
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
        setErrorMsg(err.message || 'Endpoint evaluasi ML belum merespons.')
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
        if (isMounted) setErrorMsg(err.message || 'Endpoint evaluasi ML belum merespons.')
      })
      .finally(() => {
        if (isMounted) setLoadingStatus(false)
      })
    return () => {
      isMounted = false
    }
  }, [onStatusLoaded])

  const congestionModel = mlStatus?.models?.congestion || mlStatus?.congestion_model || mlStatus
  const aqModel = mlStatus?.models?.air_quality || mlStatus?.air_quality_model
  const delayModel = mlStatus?.models?.delay_risk || mlStatus?.delay_risk_model

  const radarAxes = useMemo(() => {
    const raw =
      congestionModel?.feature_importances ||
      delayModel?.feature_importances || {
        is_rush_hour: 0.34,
        precipitation_mm: 0.24,
        distance_km: 0.18,
        hour_of_day: 0.14,
        free_flow_duration_sec: 0.10,
      }

    return Object.entries(raw)
      .map(([key, val]) => ({
        label: SHORT_FEATURE_LABELS[key] || key.slice(0, 8),
        value: Math.max(1, toSafeNumber(val, 0) * 100),
      }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 5)
  }, [congestionModel, delayModel])

  return (
    <div className="space-y-6">
      {errorMsg && (
        <div className="px-4 py-3 rounded-xl bg-amber-500/10 border border-amber-500/25 text-xs text-amber-200 flex items-center justify-between gap-3">
          <span>{errorMsg}</span>
          <button
            type="button"
            onClick={loadStatus}
            className="px-2.5 py-1 rounded-md bg-white/10 hover:bg-white/15 text-zinc-100 font-medium cursor-pointer shrink-0"
          >
            Muat Ulang
          </button>
        </div>
      )}

      {/* Highlight Row: Smooth Area Risk Trend + 5-Axis Factor Radar (Clip-Wipe + Chart Draw) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <ScrollReveal variant="clip-wipe" delay={70} className="lg:col-span-7">
          <div className="h-full rounded-xl bg-[#13161b]/95 border border-white/10 p-4 sm:p-5">
            <SmoothAreaLineChartSvg
              points={HOURLY_RISK_TREND}
              title="Tren Risiko Telat per Jam"
              valueSuffix="%"
              tone="emerald"
              maxY={100}
              yTicks={[0, 25, 50, 75, 100]}
            />
          </div>
        </ScrollReveal>

        <ScrollReveal variant="clip-wipe" delay={130} className="lg:col-span-5">
          <div className="h-full rounded-xl bg-[#13161b]/95 border border-white/10 p-4 sm:p-5">
            <FactorRadarChartSvg
              axes={radarAxes}
              tone="emerald"
              title="Radar Faktor Dominan"
            />
          </div>
        </ScrollReveal>
      </div>

      {/* Expandable 3-Model Evaluation Accordion Cards */}
      {loadingStatus && !mlStatus ? (
        <div className="space-y-3 animate-pulse">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-14 rounded-xl bg-white/[0.04]" />
          ))}
        </div>
      ) : (
        <ScrollReveal variant="clip-wipe" delay={90}>
          <div className="space-y-3.5">
            <div className="flex items-center justify-between px-1 text-[11px]">
              <span className="uppercase tracking-wider text-zinc-400 font-medium">
                Detail 3 Model Ensemble
              </span>
              <span className="font-mono text-zinc-500">Klik kartu untuk buka/tutup grafik</span>
            </div>

            <RegressorModelCard
              title="Congestion RF Regressor"
              badgeText="MODEL 01"
              modelData={congestionModel}
              unitLabel="x"
              defaultOpen
            />
            <RegressorModelCard
              title="Air Quality PM2.5 Regressor"
              badgeText="MODEL 02"
              modelData={aqModel}
              unitLabel="µg/m³"
            />
            <ClassifierModelCard
              title="Delay Risk Classifier"
              badgeText="MODEL 03"
              modelData={delayModel}
            />
          </div>
        </ScrollReveal>
      )}
    </div>
  )
}
