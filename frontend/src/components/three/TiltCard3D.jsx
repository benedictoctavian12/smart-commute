import { useEffect, useRef, useState } from 'react'
import { useLiteMode } from './use3DPerformance'

/**
 * Interactive CSS 3D depth card with cursor-tracked perspective tilt, dynamic specular
 * spotlight, and preserve-3d layering for children using translateZ(...).
 */
export default function TiltCard3D({
  children,
  className = '',
  glowColor = 'rgba(56, 189, 248, 0.22)',
  maxTilt = 9,
  scaleOnHover = 1.015,
  onClick,
  onMouseEnter,
  onMouseLeave,
  disabled = false,
  style = {},
}) {
  const cardRef = useRef(null)
  const { liteMode } = useLiteMode()
  const [hovered, setHovered] = useState(false)
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 50 })
  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  )

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const onChange = (e) => setReducedMotion(e.matches)
    if (mq.addEventListener) {
      mq.addEventListener('change', onChange)
      return () => mq.removeEventListener('change', onChange)
    }
    mq.addListener(onChange)
    return () => mq.removeListener(onChange)
  }, [])

  const isFlat = disabled || reducedMotion || liteMode

  const handlePointerMove = (e) => {
    if (isFlat || !cardRef.current) return
    const rect = cardRef.current.getBoundingClientRect()
    if (!rect.width || !rect.height) return
    const px = (e.clientX - rect.left) / rect.width
    const py = (e.clientY - rect.top) / rect.height
    const ry = (px - 0.5) * 2 * maxTilt
    const rx = -(py - 0.5) * 2 * maxTilt
    setTilt({
      rx: Number(rx.toFixed(2)),
      ry: Number(ry.toFixed(2)),
      gx: Math.round(px * 100),
      gy: Math.round(py * 100),
    })
  }

  const handleEnter = (e) => {
    setHovered(true)
    if (onMouseEnter) onMouseEnter(e)
  }

  const handleLeave = (e) => {
    setHovered(false)
    setTilt({ rx: 0, ry: 0, gx: 50, gy: 50 })
    if (onMouseLeave) onMouseLeave(e)
  }

  const transformValue = isFlat
    ? 'none'
    : hovered
      ? `perspective(1100px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) scale3d(${scaleOnHover}, ${scaleOnHover}, ${scaleOnHover})`
      : 'perspective(1100px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)'

  return (
    <div
      ref={cardRef}
      onClick={onClick}
      onPointerMove={handlePointerMove}
      onPointerEnter={handleEnter}
      onPointerLeave={handleLeave}
      data-hovered={hovered ? 'true' : 'false'}
      className={`relative ${className}`}
      style={{
        transformStyle: isFlat ? 'flat' : 'preserve-3d',
        transform: transformValue,
        transition: hovered
          ? 'transform 110ms cubic-bezier(0.22, 1, 0.36, 1)'
          : 'transform 340ms cubic-bezier(0.22, 1, 0.36, 1)',
        willChange: hovered && !isFlat ? 'transform' : 'auto',
        ...style,
      }}
    >
      {/* Dynamic specular spotlight tracking the pointer */}
      {!isFlat && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-[inherit] transition-opacity duration-300"
          style={{
            opacity: hovered ? 1 : 0,
            background: `radial-gradient(380px circle at ${tilt.gx}% ${tilt.gy}%, ${glowColor}, transparent 68%)`,
          }}
        />
      )}
      {children}
    </div>
  )
}
