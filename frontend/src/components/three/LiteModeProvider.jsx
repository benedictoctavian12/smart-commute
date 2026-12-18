import { useCallback, useEffect, useState } from 'react'
import { LiteModeContext } from './liteModeContext'

const STORAGE_KEY = 'smart_commute_lite_mode'

function getInitialLiteMode() {
  if (typeof window === 'undefined') return false
  const reduced = Boolean(
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
  if (reduced) return true
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved === 'true') return true
    if (saved === 'false') return false
  } catch {
    // Ignore storage errors
  }
  return false
}

export default function LiteModeProvider({ children }) {
  const [liteMode, setLiteModeState] = useState(getInitialLiteMode)

  const setLiteMode = useCallback((nextVal) => {
    setLiteModeState((prev) => {
      const resolved = typeof nextVal === 'function' ? nextVal(prev) : Boolean(nextVal)
      try {
        localStorage.setItem(STORAGE_KEY, String(resolved))
      } catch {
        // Ignore storage errors
      }
      if (typeof document !== 'undefined') {
        document.body.style.overflow = ''
        document.documentElement.style.overflow = ''
      }
      return resolved
    })
  }, [])

  const toggleLiteMode = useCallback(() => {
    setLiteMode((prev) => !prev)
  }, [setLiteMode])

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.dataset.liteMode = liteMode ? 'true' : 'false'
    }
  }, [liteMode])

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const onChange = (e) => {
      if (e.matches) setLiteModeState(true)
    }
    if (mq.addEventListener) {
      mq.addEventListener('change', onChange)
      return () => mq.removeEventListener('change', onChange)
    }
    mq.addListener(onChange)
    return () => mq.removeListener(onChange)
  }, [])

  return (
    <LiteModeContext.Provider value={{ liteMode, setLiteMode, toggleLiteMode }}>
      {children}
    </LiteModeContext.Provider>
  )
}
