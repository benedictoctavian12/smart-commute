import { useState, useEffect } from 'react'
import { fetchHealthStatus, fetchMlStatus } from '../../api/commuteApi'
import TiltCard3D from '../three/TiltCard3D'

export default function SystemStatusBar() {
  const [timeStr, setTimeStr] = useState('')
  const [mlStatus, setMlStatus] = useState(null)
  const [health, setHealth] = useState(null)

  useEffect(() => {
    const updateTime = () => {
      setTimeStr(
        new Date().toLocaleTimeString('id-ID', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit'
        })
      )
    }
    updateTime()
    const timer = setInterval(updateTime, 1000)
    return () => clearInterval(timer)
  }, [])

  useEffect(() => {
    let isMounted = true
    Promise.allSettled([fetchHealthStatus(), fetchMlStatus()]).then(([healthRes, mlRes]) => {
      if (!isMounted) return
      if (healthRes.status === 'fulfilled') setHealth(healthRes.value)
      if (mlRes.status === 'fulfilled') setMlStatus(mlRes.value)
    })
    return () => {
      isMounted = false
    }
  }, [])

  const isHealthy = health?.status === 'healthy'
  const accValue = mlStatus?.accuracy_pct ?? mlStatus?.accuracy_percentage
  const hasValidAcc = accValue != null && Number.isFinite(Number(accValue))
  const mlBadgeText =
    mlStatus && hasValidAcc
      ? `ML Engine: Active • Acc: ${Number(accValue).toFixed(1)}%`
      : 'ML Engine: Standby'

  const uptimeSec = Number.isFinite(Number(health?.uptime_seconds))
    ? Math.max(0, Math.floor(Number(health.uptime_seconds)))
    : 0
  const healthLabel = health
    ? isHealthy
      ? `API HEALTHY • 3/3 MODELS • UP ${uptimeSec}s`
      : 'API DEGRADED • CHECK MODELS'
    : 'SYSTEM READY • SMART COMMUTE OS'

  return (
    <TiltCard3D
      maxTilt={4}
      scaleOnHover={1.004}
      glowColor="rgba(56, 189, 248, 0.16)"
      className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400 font-mono tracking-wider rounded-2xl bg-slate-950/75 border border-slate-800/80 px-4 py-2.5 backdrop-blur-xl shadow-lg"
    >
      <div className="flex items-center gap-2" style={{ transform: 'translateZ(12px)' }}>
        <span
          className={`w-2 h-2 rounded-full animate-pulse ${
            health && !isHealthy ? 'bg-amber-400' : 'bg-emerald-400'
          }`}
        />
        <span className="text-slate-200">{healthLabel}</span>
      </div>
      <div className="flex flex-wrap items-center gap-3" style={{ transform: 'translateZ(14px)' }}>
        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md border text-[11px] ${
            mlStatus
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
              : 'bg-slate-900 border-slate-800 text-slate-400'
          }`}
        >
          <span
            className={`w-1.5 h-1.5 rounded-full ${
              mlStatus ? 'bg-emerald-400 animate-pulse' : 'bg-slate-500'
            }`}
          />
          {mlBadgeText}
        </span>
        <span className="text-slate-300">{timeStr || '00:00:00'} WIB</span>
        <span className="px-2 py-0.5 rounded-md bg-slate-900 border border-slate-800 text-[11px] text-sky-400">
          v2.4 Core
        </span>
      </div>
    </TiltCard3D>
  )
}
