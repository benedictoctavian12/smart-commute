import { useState, useEffect } from 'react'
import { fetchMlStatus } from '../../api/commuteApi'

export default function SystemStatusBar() {
  const [timeStr, setTimeStr] = useState('')
  const [mlStatus, setMlStatus] = useState(null)

  useEffect(() => {
    const updateTime = () => {
      const now = new Date()
      setTimeStr(
        now.toLocaleTimeString('id-ID', {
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
    fetchMlStatus()
      .then((data) => {
        if (isMounted) setMlStatus(data)
      })
      .catch(() => {})
    return () => {
      isMounted = false
    }
  }, [])

  const accValue = mlStatus?.accuracy_pct ?? mlStatus?.accuracy_percentage
  const mlBadgeText =
    mlStatus && accValue !== undefined
      ? `ML Engine: Active • Acc: ${Number(accValue).toFixed(1)}%`
      : 'ML Engine: Standby'

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400 font-mono tracking-wider border-b border-slate-800/60 pb-3">
      <div className="flex items-center gap-2">
        <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
        <span className="text-slate-300">SYSTEM READY &bull; SMART COMMUTE OS</span>
      </div>
      <div className="flex flex-wrap items-center gap-3">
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
        <span className="text-slate-400">{timeStr || '00:00:00'} WIB</span>
        <span className="px-2 py-0.5 rounded-md bg-slate-900 border border-slate-800 text-[11px] text-sky-400">
          v2.4 Core
        </span>
      </div>
    </div>
  )
}
