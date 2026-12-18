import { useState, useEffect } from 'react'

export default function GlassyLoader({ isVisible, message = 'Menyiapkan SmartCommute...' }) {
  const [hasExited, setHasExited] = useState(!isVisible)

  useEffect(() => {
    if (isVisible) return undefined
    const timer = setTimeout(() => {
      setHasExited(true)
    }, 350)
    return () => clearTimeout(timer)
  }, [isVisible])

  if (!isVisible && hasExited) return null

  return (
    <div
      className={`fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-[#0e1013]/95 backdrop-blur-md transition-opacity duration-300 ease-out ${
        isVisible ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
      }`}
    >
      <div className="w-8 h-8 rounded-full border-2 border-white/10 border-t-emerald-500 animate-spin" />
      <p className="mt-4 text-xs font-medium text-zinc-300 tracking-wide">
        SmartCommute
      </p>
      <p className="mt-1 text-[11px] text-zinc-500">{message}</p>
    </div>
  )
}
