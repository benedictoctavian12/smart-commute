import { useReplayInView } from './useReplayInView'

/**
 * Lightweight replayable viewport scroll-reveal container.
 * Uses GPU-friendly opacity + translateY transitions (600ms ease-out).
 * Replays smoothly whenever entering/leaving viewport (scroll down & scroll back up).
 * Note: Never wrap interactive map containers (CommuteMap) with this component.
 */
export default function ScrollReveal({
  children,
  delay = 0,
  className = '',
  threshold = 0.12,
  rootMargin = '-20px 0px -20px 0px',
}) {
  const { ref, inView, bypassMotion } = useReplayInView({ threshold, rootMargin })

  if (bypassMotion) {
    return (
      <div ref={ref} className={className}>
        {children}
      </div>
    )
  }

  return (
    <div
      ref={ref}
      className={`transform-gpu transition-[opacity,transform] duration-[600ms] ease-out will-change-[opacity,transform] ${
        inView ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'
      } ${className}`}
      style={delay > 0 && inView ? { transitionDelay: `${delay}ms` } : undefined}
    >
      {children}
    </div>
  )
}
