import { useState, useEffect } from 'react'
import { fetchHealthStatus, fetchMlStatus } from '../../api/commuteApi'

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
        })
      )
    }
    updateTime()
    const timer = setInterval(updateTime, 15000)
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

  const isDegraded = Boolean(health && health.status !== 'healthy')
  const accValue = mlStatus?.accuracy_pct ?? mlStatus?.accuracy_percentage
  const hasValidAcc = accValue != null && Number.isFinite(Number(accValue))

  return (
    <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 py-2.5 px-4 rounded-xl bg-[#13161b] border border-white/10 text-xs text-zinc-400">
      <div className="flex items-center gap-2.5 min-w-0">
        <span className="relative flex h-2 w-2 shrink-0">
          <span
            className={`absolute inline-flex h-full w-full rounded-full animate-live-breath ${
              isDegraded ? 'bg-amber-400' : 'bg-emerald-400'
            }`}
          />
          <span
            className={`relative inline-flex rounded-full h-2 w-2 ${
              isDegraded ? 'bg-amber-500' : 'bg-emerald-500'
            }`}
          />
        </span>
        <span className="text-zinc-200 font-medium">
          {isDegraded ? 'Koneksi sedang melambat' : 'Data rute & cuaca aktif'}
        </span>
        <span className="hidden sm:inline text-zinc-600">&bull;</span>
        <span className="hidden sm:inline text-zinc-400 truncate">
          Pemantauan perjalanan komuter real-time
        </span>
      </div>

      <div className="flex items-center gap-4 text-zinc-400 tabular-nums">
        {hasValidAcc && (
          <span className="hidden md:inline text-zinc-400">
            Akurasi estimasi{' '}
            <strong className="text-emerald-400 font-medium">
              {Number(accValue).toFixed(1)}%
            </strong>
          </span>
        )}
        <span className="text-zinc-300 font-medium">{timeStr || '--:--'} WIB</span>
      </div>
    </div>
  )
}
