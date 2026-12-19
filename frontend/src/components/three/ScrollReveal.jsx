import { useReplayInView } from './useReplayInView'

const VARIANT_CLASSES = {
  rise: 'sr-rise',
  hero: 'sr-hero',
  'slide-left': 'sr-slide-left',
  'slide-right': 'sr-slide-right',
  'card-3d': 'sr-card-3d',
  'clip-wipe': 'sr-clip-wipe',
  'depth-zoom': 'sr-depth-zoom',
}

/**
 * Lightweight replayable viewport scroll-reveal container with section-specific variants.
 * Replays smoothly whenever entering/leaving viewport (scroll down & scroll back up).
 * Honors prefers-reduced-motion and LiteModeProvider.
 * Note: Never wrap interactive map containers (CommuteMap canvas) with this component.
 */
export default function ScrollReveal({
  children,
  variant = 'rise',
  delay = 0,
  className = '',
  threshold = 0.1,
  rootMargin = '-18px 0px -18px 0px',
}) {
  const { ref, inView, bypassMotion } = useReplayInView({ threshold, rootMargin })

  if (bypassMotion) {
    return (
      <div ref={ref} className={className}>
        {children}
      </div>
    )
  }

  const variantClass = VARIANT_CLASSES[variant] || VARIANT_CLASSES.rise

  return (
    <div
      ref={ref}
      data-in-view={inView ? 'true' : 'false'}
      className={`sr-node ${variantClass} ${className}`}
      style={delay > 0 && inView ? { transitionDelay: `${delay}ms` } : undefined}
    >
      {children}
    </div>
  )
}
