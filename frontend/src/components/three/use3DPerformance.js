import { useContext, useEffect, useRef, useState } from 'react'
import { LiteModeContext } from './liteModeContext'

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

/**
 * Traverse a Three.js scene and dispose all geometries, materials, and textures on unmount
 * so offscreen WebGL contexts do not accumulate in GPU/RAM.
 */
export function disposeThreeScene(scene, gl) {
  if (scene) {
    scene.traverse((obj) => {
      if (obj.geometry && typeof obj.geometry.dispose === 'function') {
        obj.geometry.dispose()
      }
      if (obj.material) {
        const materials = Array.isArray(obj.material) ? obj.material : [obj.material]
        materials.forEach((mat) => {
          if (!mat) return
          const texKeys = ['map', 'emissiveMap', 'normalMap', 'roughnessMap', 'metalnessMap', 'alphaMap']
          texKeys.forEach((key) => {
            if (mat[key] && typeof mat[key].dispose === 'function') {
              mat[key].dispose()
            }
          })
          if (typeof mat.dispose === 'function') {
            mat.dispose()
          }
        })
      }
    })
  }
  if (gl?.renderLists?.dispose) {
    gl.renderLists.dispose()
  }
  if (gl?.dispose) {
    gl.dispose()
  }
}

export function useLiteMode() {
  return useContext(LiteModeContext)
}

function getInitialReducedMotion() {
  if (typeof window === 'undefined' || !window.matchMedia) return false
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

/**
 * Coordinate viewport visibility (to completely unmount offscreen WebGL canvases),
 * tab activity, Lite Mode, WebGL capability, and reduced-motion preferences.
 */
export function use3DPerformance({ forceStatic = false, rootMargin = '120px 0px' } = {}) {
  const containerRef = useRef(null)
  const { liteMode } = useLiteMode()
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
      { threshold: 0.01, rootMargin }
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [rootMargin])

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

  const canRender3D = webglSupported && !reducedMotion && !liteMode
  const shouldMountCanvas = canRender3D && isInView
  const shouldAnimate = shouldMountCanvas && isTabVisible && !forceStatic

  return {
    containerRef,
    isInView,
    isTabVisible,
    reducedMotion,
    webglSupported,
    liteMode,
    canRender3D,
    shouldMountCanvas,
    shouldAnimate,
  }
}
