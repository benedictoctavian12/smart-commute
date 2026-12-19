import { useEffect, useRef, useState } from 'react'
import { useLiteMode } from './use3DPerformance'

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches
  })

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const onChange = (e) => setReduced(e.matches)
    if (mq.addEventListener) {
      mq.addEventListener('change', onChange)
      return () => mq.removeEventListener('change', onChange)
    }
    mq.addListener(onChange)
    return () => mq.removeListener(onChange)
  }, [])

  return reduced
}

/**
 * Replayable IntersectionObserver hook.
 * Never calls unobserve() after first appearance, so elements re-animate
 * whenever scrolled past (down or back up). Honors LiteMode and prefers-reduced-motion.
 */
export function useReplayInView({
  threshold = 0.12,
  rootMargin = '-24px 0px -24px 0px',
} = {}) {
  const ref = useRef(null)
  const { liteMode } = useLiteMode()
  const reducedMotion = usePrefersReducedMotion()
  const supportsObserver = typeof IntersectionObserver !== 'undefined'
  const bypassMotion = liteMode || reducedMotion || !supportsObserver
  const [inView, setInView] = useState(false)

  useEffect(() => {
    if (bypassMotion) return undefined
    const el = ref.current
    if (!el) return undefined

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0]
        if (!entry) return
        setInView(entry.isIntersecting)
      },
      { threshold, rootMargin }
    )

    observer.observe(el)
    return () => observer.disconnect()
  }, [bypassMotion, threshold, rootMargin])

  return { ref, inView: bypassMotion || inView, bypassMotion }
}
