import { useState, useEffect } from 'react'
import { fetchHealthStatus } from '../../api/commuteApi'

export default function SystemStatusBar() {
  const [timeStr, setTimeStr] = useState('')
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
    fetchHealthStatus()
      .then((res) => {
        if (isMounted) setHealth(res)
      })
      .catch(() => {})
    return () => {
      isMounted = false
    }
  }, [])

  const isDegraded = Boolean(health && health.status !== 'healthy')

  return (
    <div className="inline-flex w-fit max-w-full flex-wrap items-center gap-x-3 gap-y-1 py-1.5 px-3 rounded-full bg-[#13161b]/90 border border-white/10 text-xs text-zinc-400">
      <div className="flex items-center gap-2 min-w-0">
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
        <span className="text-zinc-200 font-medium truncate">
          {isDegraded ? 'Koneksi melambat' : 'Rute & cuaca aktif'}
        </span>
      </div>

      <span className="text-zinc-600">&bull;</span>

      <span className="text-zinc-300 font-mono text-[11px] font-medium tabular-nums shrink-0">
        {timeStr || '--:--'} WIB
      </span>
    </div>
  )
}
