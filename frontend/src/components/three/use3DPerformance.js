import { useEffect, useRef, useState } from 'react'

let cachedWebGLSupport = null

/**
 * Detect whether WebGL2 or WebGL1 is available on the client GPU without leaking contexts.
 */
export function detectWebGLSupport() {
  if (cachedWebGLSupport !== null) return cachedWebGLSupport
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    cachedWebGLSupport = false
    return false
  }
  try {
    const canvas = document.createElement('canvas')
    const gl =
      canvas.getContext('webgl2', { powerPreference: 'high-performance' }) ||
      canvas.getContext('webgl', { powerPreference: 'high-performance' }) ||
      canvas.getContext('experimental-webgl')
    cachedWebGLSupport = Boolean(gl)
    if (gl) {
      const loseCtx = gl.getExtension('WEBGL_lose_context')
      if (loseCtx) loseCtx.loseContext()
    }
  } catch {
    cachedWebGLSupport = false
  }
  return cachedWebGLSupport
}

function getInitialReducedMotion() {
  if (typeof window === 'undefined' || !window.matchMedia) return false
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

/**
 * Coordinate viewport visibility, tab activity, WebGL capability, and reduced-motion
 * preferences so WebGL render loops automatically pause off-screen or in inactive tabs.
 */
export function use3DPerformance({ forceStatic = false } = {}) {
  const containerRef = useRef(null)
  const [isInView, setIsInView] = useState(true)
  const [isTabVisible, setIsTabVisible] = useState(() =>
    typeof document === 'undefined' ? true : document.visibilityState !== 'hidden'
  )
  const [reducedMotion, setReducedMotion] = useState(getInitialReducedMotion)
  const [webglSupported] = useState(detectWebGLSupport)

  useEffect(() => {
    const el = containerRef.current
    if (!el || typeof IntersectionObserver === 'undefined') return undefined

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0]
        if (entry) setIsInView(entry.isIntersecting)
      },
      { threshold: 0.05 }
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (typeof document === 'undefined') return undefined
    const handleVisibility = () => {
      setIsTabVisible(document.visibilityState !== 'hidden')
    }
    document.addEventListener('visibilitychange', handleVisibility)
    return () => document.removeEventListener('visibilitychange', handleVisibility)
  }, [])

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const onChange = (event) => setReducedMotion(event.matches)
    if (mq.addEventListener) {
      mq.addEventListener('change', onChange)
      return () => mq.removeEventListener('change', onChange)
    }
    mq.addListener(onChange)
    return () => mq.removeListener(onChange)
  }, [])

  const canRender3D = webglSupported && !reducedMotion
  const shouldAnimate = canRender3D && isInView && isTabVisible && !forceStatic

  return {
    containerRef,
    isInView,
    isTabVisible,
    reducedMotion,
    webglSupported,
    canRender3D,
    shouldAnimate,
  }
}
