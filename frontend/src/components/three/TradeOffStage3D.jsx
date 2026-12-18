import { useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Html, OrbitControls } from '@react-three/drei'
import { Crown, RotateCcw, RotateCw, Sparkles } from 'lucide-react'
import SceneErrorBoundary from './SceneErrorBoundary'
import { disposeThreeScene, use3DPerformance } from './use3DPerformance'
import {
  METRIC_CONFIG,
  MODE_META,
  MODE_ORDER,
  computeDssPenalty,
  formatDurationCompact,
  parsePm25,
} from './tradeOffUtils'

function SceneDisposer() {
  const { scene, gl } = useThree()
  useEffect(() => {
    return () => {
      disposeThreeScene(scene, gl)
    }
  }, [scene, gl])
  return null
}

function KrlModel3D({ isWinner }) {
  return (
    <group>
      <mesh position={[0, 0.28, 0]}>
        <boxGeometry args={[2.1, 0.48, 0.56]} />
        <meshStandardMaterial color="#0f172a" roughness={0.3} metalness={0.65} />
      </mesh>
      <mesh position={[0, 0.24, 0]}>
        <boxGeometry args={[2.12, 0.1, 0.58]} />
        <meshBasicMaterial color={isWinner ? '#34d399' : '#10b981'} toneMapped={false} />
      </mesh>
      <mesh position={[0, 0.36, 0]}>
        <boxGeometry args={[1.65, 0.12, 0.575]} />
        <meshBasicMaterial color="#7dd3fc" toneMapped={false} />
      </mesh>
      <mesh position={[1.05, 0.26, 0]} rotation={[0, 0, -0.35]}>
        <boxGeometry args={[0.28, 0.44, 0.52]} />
        <meshStandardMaterial color="#1e293b" roughness={0.25} metalness={0.7} />
      </mesh>
      <mesh position={[-0.3, 0.6, 0]}>
        <boxGeometry args={[0.45, 0.08, 0.26]} />
        <meshStandardMaterial color="#94a3b8" metalness={0.8} roughness={0.2} />
      </mesh>
    </group>
  )
}

function MotorcycleModel3D() {
  return (
    <group>
      <mesh position={[-0.55, 0.22, 0]}>
        <torusGeometry args={[0.22, 0.065, 6, 14]} />
        <meshStandardMaterial color="#0f172a" roughness={0.5} metalness={0.4} />
      </mesh>
      <mesh position={[0.55, 0.22, 0]}>
        <torusGeometry args={[0.22, 0.065, 6, 14]} />
        <meshStandardMaterial color="#0f172a" roughness={0.5} metalness={0.4} />
      </mesh>
      <mesh position={[-0.55, 0.22, 0]}>
        <torusGeometry args={[0.14, 0.02, 6, 12]} />
        <meshBasicMaterial color="#fbbf24" toneMapped={false} />
      </mesh>
      <mesh position={[0.55, 0.22, 0]}>
        <torusGeometry args={[0.14, 0.02, 6, 12]} />
        <meshBasicMaterial color="#fbbf24" toneMapped={false} />
      </mesh>
      <mesh position={[0, 0.36, 0]} rotation={[0, 0, 0.14]}>
        <boxGeometry args={[1.05, 0.22, 0.24]} />
        <meshStandardMaterial color="#f59e0b" roughness={0.3} metalness={0.6} />
      </mesh>
      <mesh position={[0.42, 0.56, 0]} rotation={[0, 0, -0.45]}>
        <boxGeometry args={[0.32, 0.28, 0.22]} />
        <meshStandardMaterial color="#1e293b" roughness={0.35} metalness={0.6} />
      </mesh>
      <mesh position={[0.58, 0.52, 0]}>
        <boxGeometry args={[0.06, 0.1, 0.14]} />
        <meshBasicMaterial color="#fef08a" toneMapped={false} />
      </mesh>
      <mesh position={[0.32, 0.68, 0]}>
        <boxGeometry args={[0.06, 0.06, 0.56]} />
        <meshStandardMaterial color="#cbd5e1" metalness={0.7} roughness={0.25} />
      </mesh>
    </group>
  )
}

function CarModel3D() {
  return (
    <group>
      <mesh position={[0, 0.24, 0]}>
        <boxGeometry args={[1.95, 0.3, 0.86]} />
        <meshStandardMaterial color="#0ea5e9" roughness={0.28} metalness={0.65} />
      </mesh>
      <mesh position={[-0.08, 0.48, 0]}>
        <boxGeometry args={[1.08, 0.26, 0.72]} />
        <meshStandardMaterial color="#0f172a" roughness={0.2} metalness={0.8} />
      </mesh>
      <mesh position={[0.42, 0.46, 0]} rotation={[0, 0, -0.42]}>
        <boxGeometry args={[0.14, 0.24, 0.68]} />
        <meshBasicMaterial color="#7dd3fc" toneMapped={false} />
      </mesh>
      {[
        [-0.58, 0.14, 0.44],
        [0.58, 0.14, 0.44],
        [-0.58, 0.14, -0.44],
        [0.58, 0.14, -0.44],
      ].map(([wx, wy, wz], idx) => (
        <mesh key={idx} position={[wx, wy, wz]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.16, 0.16, 0.1, 10]} />
          <meshStandardMaterial color="#020617" roughness={0.6} />
        </mesh>
      ))}
      <mesh position={[0.98, 0.24, 0.28]}>
        <boxGeometry args={[0.04, 0.08, 0.16]} />
        <meshBasicMaterial color="#e0f2fe" toneMapped={false} />
      </mesh>
      <mesh position={[0.98, 0.24, -0.28]}>
        <boxGeometry args={[0.04, 0.08, 0.16]} />
        <meshBasicMaterial color="#e0f2fe" toneMapped={false} />
      </mesh>
      <mesh position={[-0.98, 0.26, 0]}>
        <boxGeometry args={[0.04, 0.07, 0.72]} />
        <meshBasicMaterial color="#fb7185" toneMapped={false} />
      </mesh>
    </group>
  )
}

function WinnerCrown3D() {
  const crownRef = useRef(null)

  useFrame(({ clock }) => {
    if (!crownRef.current) return
    const t = clock.getElapsedTime()
    crownRef.current.rotation.y = t * 1.15
    crownRef.current.position.y = 2.05 + Math.sin(t * 2.6) * 0.1
  })

  return (
    <group ref={crownRef} position={[0, 2.05, 0]}>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.32, 0.055, 6, 16]} />
        <meshStandardMaterial color="#fbbf24" emissive="#f59e0b" emissiveIntensity={0.6} metalness={0.8} roughness={0.2} />
      </mesh>
      {[0, 1, 2, 3, 4].map((idx) => {
        const angle = (idx / 5) * Math.PI * 2
        return (
          <mesh
            key={idx}
            position={[Math.cos(angle) * 0.29, 0.16, Math.sin(angle) * 0.29]}
          >
            <coneGeometry args={[0.075, 0.26, 4]} />
            <meshStandardMaterial color="#fcd34d" emissive="#f59e0b" emissiveIntensity={0.65} metalness={0.85} roughness={0.15} />
          </mesh>
        )
      })}
      <mesh position={[0, 0.26, 0]}>
        <octahedronGeometry args={[0.11, 0]} />
        <meshBasicMaterial color="#34d399" toneMapped={false} />
      </mesh>
    </group>
  )
}

function WinnerHaloRing3D() {
  const ringRef = useRef(null)

  useFrame(({ clock }) => {
    if (!ringRef.current) return
    const t = clock.getElapsedTime()
    const scale = 1 + ((t * 0.55) % 1) * 0.42
    ringRef.current.scale.set(scale, scale, 1)
    ringRef.current.material.opacity = (1 - ((t * 0.55) % 1)) * 0.6
  })

  return (
    <mesh ref={ringRef} position={[0, 0.055, -0.5]} rotation={[-Math.PI / 2, 0, 0]}>
      <ringGeometry args={[1.65, 1.85, 22]} />
      <meshBasicMaterial color="#34d399" transparent opacity={0.5} />
    </mesh>
  )
}

function CameraFocusController({ lockedX, controlsRef }) {
  useFrame((state, delta) => {
    const controls = controlsRef.current
    const cam = state.camera
    if (!controls || !controls.target) return

    const step = Math.min(1, delta * 4.5)
    const hasFocus = lockedX !== null && lockedX !== undefined

    const desiredTargetX = hasFocus ? lockedX : 0
    const desiredTargetY = hasFocus ? 0.55 : 0
    const desiredTargetZ = hasFocus ? 0.25 : 0

    controls.target.x += (desiredTargetX - controls.target.x) * step
    controls.target.y += (desiredTargetY - controls.target.y) * step
    controls.target.z += (desiredTargetZ - controls.target.z) * step

    if (hasFocus) {
      const desiredCamX = lockedX * 0.72
      const desiredCamY = 4.1
      const desiredCamZ = 8.1
      cam.position.x += (desiredCamX - cam.position.x) * (step * 0.75)
      cam.position.y += (desiredCamY - cam.position.y) * (step * 0.75)
      cam.position.z += (desiredCamZ - cam.position.z) * (step * 0.75)
    }

    controls.update()
  })

  return null
}

function MetricPillar3D({
  x,
  z,
  targetHeight,
  color,
  dimmed,
  highlighted,
  onHover,
  onLeave,
  onSelect,
}) {
  const barGroupRef = useRef(null)
  const capRef = useRef(null)
  const currentHeightRef = useRef(0.12)

  useFrame((_, delta) => {
    const clampedTarget = Math.max(0.16, targetHeight)
    const speed = Math.min(1, delta * 8)
    currentHeightRef.current += (clampedTarget - currentHeightRef.current) * speed
    const h = currentHeightRef.current

    if (barGroupRef.current) {
      barGroupRef.current.scale.set(highlighted ? 1.18 : 1, h, highlighted ? 1.18 : 1)
      barGroupRef.current.position.y = h / 2
    }
    if (capRef.current) {
      capRef.current.position.y = h + 0.04
      capRef.current.scale.setScalar(highlighted ? 1.2 : 1)
    }
  })

  return (
    <group position={[x, 0, z]}>
      <mesh
        ref={barGroupRef}
        position={[0, 0.1, 0]}
        onPointerOver={(e) => {
          e.stopPropagation()
          onHover()
        }}
        onPointerOut={(e) => {
          e.stopPropagation()
          onLeave()
        }}
        onClick={(e) => {
          e.stopPropagation()
          onSelect()
        }}
      >
        <boxGeometry args={[0.42, 1, 0.42]} />
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={highlighted ? 0.7 : dimmed ? 0.08 : 0.32}
          transparent
          opacity={dimmed ? 0.24 : 0.94}
          roughness={0.25}
          metalness={0.45}
        />
      </mesh>
      <mesh ref={capRef} position={[0, 0.2, 0]}>
        <boxGeometry args={[0.46, 0.055, 0.46]} />
        <meshBasicMaterial color={color} transparent opacity={dimmed ? 0.26 : 1} toneMapped={false} />
      </mesh>
    </group>
  )
}

function ModeStation3D({
  option,
  normalizedMetrics,
  activeMetric,
  isFocused,
  isModeHovered,
  otherModeDimmed,
  hoveredMetricKey,
  onHover,
  onLeave,
  onSelect,
}) {
  const vehicleRef = useRef(null)
  const meta = MODE_META[option.key] || MODE_META.car
  const isWinner = Boolean(option.recommended)
  const isSelected = Boolean(option.is_selected)
  const penalty = computeDssPenalty(option)

  useFrame(({ clock }) => {
    if (!vehicleRef.current) return
    const t = clock.getElapsedTime()
    vehicleRef.current.position.y = 0.78 + Math.sin(t * 2 + meta.x) * 0.07
    vehicleRef.current.rotation.y = Math.sin(t * 0.7 + meta.x) * 0.16
  })

  return (
    <group position={[meta.x, 0, 0]}>
      <mesh
        position={[0, -0.08, -0.5]}
        onPointerOver={(e) => {
          e.stopPropagation()
          onHover(option.key, null)
        }}
        onPointerOut={(e) => {
          e.stopPropagation()
          onLeave()
        }}
        onClick={(e) => {
          e.stopPropagation()
          onSelect(option.key)
        }}
      >
        <cylinderGeometry args={[1.65, 1.85, 0.22, 6]} />
        <meshStandardMaterial
          color={isWinner ? '#064e3b' : isFocused || isModeHovered || isSelected ? '#0c4a6e' : '#0f172a'}
          roughness={0.45}
          metalness={0.6}
        />
      </mesh>

      <mesh position={[0, 0.04, -0.5]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.48, 1.66, 20]} />
        <meshBasicMaterial
          color={isWinner ? '#34d399' : isFocused || isModeHovered || isSelected ? '#38bdf8' : meta.accent}
          transparent
          opacity={otherModeDimmed ? 0.18 : isWinner || isFocused || isModeHovered ? 0.95 : 0.45}
        />
      </mesh>

      {isWinner && (
        <>
          <WinnerHaloRing3D />
          <mesh position={[0, 2.2, -0.5]}>
            <coneGeometry args={[1.85, 4.4, 18, 1, true]} />
            <meshBasicMaterial
              color="#10b981"
              transparent
              opacity={otherModeDimmed ? 0.05 : 0.12}
              side={2}
              depthWrite={false}
            />
          </mesh>
        </>
      )}

      <group
        ref={vehicleRef}
        position={[0, 0.78, -0.5]}
        onPointerOver={(e) => {
          e.stopPropagation()
          onHover(option.key, null)
        }}
        onPointerOut={(e) => {
          e.stopPropagation()
          onLeave()
        }}
        onClick={(e) => {
          e.stopPropagation()
          onSelect(option.key)
        }}
      >
        {option.key === 'krl' && <KrlModel3D isWinner={isWinner} />}
        {option.key === 'motorcycle' && <MotorcycleModel3D />}
        {option.key === 'car' && <CarModel3D />}
      </group>

      {isWinner && (
        <group position={[0, 0, -0.5]}>
          <WinnerCrown3D />
          <Html position={[0, 2.8, 0]} center distanceFactor={11} occlude={false}>
            <div className="pointer-events-none px-2.5 py-0.5 rounded-full bg-emerald-950/95 border border-emerald-400/75 text-emerald-300 font-mono text-[10px] font-bold whitespace-nowrap shadow-lg shadow-emerald-500/30 flex items-center gap-1">
              <span>DSS WINNER</span>
            </div>
          </Html>
        </group>
      )}

      <Html position={[0, 1.52, 0.7]} center distanceFactor={11.5} occlude={false}>
        <div
          className={`pointer-events-none px-2.5 py-1 rounded-xl border backdrop-blur-md text-center shadow-lg transition-opacity duration-200 ${
            otherModeDimmed ? 'opacity-45' : 'opacity-100'
          } ${
            isWinner
              ? 'bg-emerald-950/90 border-emerald-400/65 text-emerald-200'
              : isFocused || isModeHovered
                ? 'bg-slate-900/95 border-sky-400/70 text-white'
                : 'bg-slate-950/85 border-slate-700/80 text-slate-200'
          }`}
        >
          <p className="font-mono text-[10px] font-bold whitespace-nowrap">{meta.short}</p>
          <p className="font-mono text-[10px] text-slate-300 whitespace-nowrap">
            {formatDurationCompact(option.duration_min)} &bull; {penalty}
          </p>
        </div>
      </Html>

      {METRIC_CONFIG.map((metric) => {
        const valNorm = normalizedMetrics[metric.key] ?? 0.2
        const height = 0.28 + valNorm * 2.15
        const dimmed =
          otherModeDimmed || (activeMetric !== 'all' && activeMetric !== metric.key)
        const highlighted =
          !otherModeDimmed &&
          (activeMetric === metric.key ||
            (isModeHovered && (!hoveredMetricKey || hoveredMetricKey === metric.key)) ||
            (isFocused && !isModeHovered))

        return (
          <MetricPillar3D
            key={metric.key}
            x={metric.dx}
            z={1.55}
            targetHeight={height}
            color={metric.color}
            dimmed={dimmed}
            highlighted={highlighted}
            onHover={() => onHover(option.key, metric.key)}
            onLeave={onLeave}
            onSelect={() => onSelect(option.key)}
          />
        )
      })}
    </group>
  )
}

function Css25DFallbackStage({
  orderedOptions,
  activeMetric,
  focusedKey,
  hoveredKey,
  onHoverMode,
  onSelectMode,
}) {
  const maxDur = Math.max(...orderedOptions.map((o) => Number(o.duration_min) || 1), 1)
  const maxCo2 = Math.max(...orderedOptions.map((o) => Number(o.co2_grams) || 1), 1)
  const maxPm = Math.max(...orderedOptions.map((o) => parsePm25(o.aqi_risk) || 1), 1)
  const highlightTarget = hoveredKey || focusedKey

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 sm:p-6">
      {orderedOptions.map((opt) => {
        const meta = MODE_META[opt.key] || MODE_META.car
        const pm25 = parsePm25(opt.aqi_risk)
        const isActive = highlightTarget === opt.key
        const isDimmed = Boolean(highlightTarget && highlightTarget !== opt.key)
        const bars = [
          { key: 'duration', label: 'Waktu', pct: (opt.duration_min / maxDur) * 100, val: formatDurationCompact(opt.duration_min), color: 'bg-sky-400' },
          { key: 'p_late', label: 'Telat', pct: opt.p_late * 100, val: `${Math.round(opt.p_late * 100)}%`, color: 'bg-rose-400' },
          { key: 'co2', label: 'CO₂', pct: (opt.co2_grams / maxCo2) * 100, val: `${Math.round(opt.co2_grams)}g`, color: 'bg-amber-400' },
          { key: 'pm25', label: 'PM2.5', pct: (pm25 / maxPm) * 100, val: `${pm25.toFixed(1)}`, color: 'bg-violet-400' },
        ]
        return (
          <button
            type="button"
            key={opt.key}
            onMouseEnter={() => onHoverMode && onHoverMode(opt.key)}
            onMouseLeave={() => onHoverMode && onHoverMode(null)}
            onClick={() => onSelectMode && onSelectMode(opt.key)}
            className={`text-left p-4 rounded-2xl border transition-all duration-200 cursor-pointer ${
              isDimmed ? 'opacity-65 scale-[0.985]' : 'opacity-100'
            } ${
              isActive
                ? 'bg-slate-900/95 border-sky-400/70 shadow-lg shadow-sky-500/15 scale-[1.02]'
                : opt.recommended
                  ? 'bg-emerald-950/35 border-emerald-500/40'
                  : 'bg-slate-950/80 border-slate-800 hover:border-slate-700'
            }`}
          >
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm font-bold text-white">{meta.short}</span>
              {opt.recommended && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/40 text-emerald-300 text-[10px] font-bold">
                  <Crown className="w-3 h-3" /> WINNER
                </span>
              )}
            </div>
            <div className="space-y-2">
              {bars.map((b) => {
                const muted = activeMetric !== 'all' && activeMetric !== b.key
                return (
                  <div key={b.key} className={`space-y-1 transition-opacity ${muted ? 'opacity-35' : 'opacity-100'}`}>
                    <div className="flex justify-between text-[11px] font-mono text-slate-300">
                      <span>{b.label}</span>
                      <span>{b.val}</span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-900 overflow-hidden">
                      <div className={`h-full rounded-full ${b.color} transition-all duration-500`} style={{ width: `${Math.max(8, Math.min(100, b.pct))}%` }} />
                    </div>
                  </div>
                )
              })}
            </div>
          </button>
        )
      })}
    </div>
  )
}

export default function TradeOffStage3D({
  results,
  focusedMode,
  hoveredMode,
  onHoverMode,
  onSelectMode,
  onResetFocus,
}) {
  const [activeMetric, setActiveMetric] = useState('all')
  const [autoRotate, setAutoRotate] = useState(true)
  const [hoveredState, setHoveredState] = useState(null)
  const controlsRef = useRef(null)
  const { containerRef, shouldMountCanvas, shouldAnimate, liteMode } = use3DPerformance({
    rootMargin: '120px 0px',
  })

  const orderedOptions = useMemo(() => {
    const byKey = new Map((results || []).map((item) => [item.key, item]))
    const sorted = MODE_ORDER.map((k) => byKey.get(k)).filter(Boolean)
    return sorted.length > 0 ? sorted : results || []
  }, [results])

  const normalizedByMode = useMemo(() => {
    const maxDur = Math.max(...orderedOptions.map((o) => Number(o.duration_min) || 1), 1)
    const maxCo2 = Math.max(...orderedOptions.map((o) => Number(o.co2_grams) || 1), 1)
    const maxPm = Math.max(...orderedOptions.map((o) => parsePm25(o.aqi_risk) || 1), 1)

    const map = {}
    orderedOptions.forEach((opt) => {
      map[opt.key] = {
        duration: Number(opt.duration_min || 0) / maxDur,
        p_late: Math.min(1, Math.max(0, Number(opt.p_late || 0))),
        co2: Number(opt.co2_grams || 0) / maxCo2,
        pm25: parsePm25(opt.aqi_risk) / maxPm,
      }
    })
    return map
  }, [orderedOptions])

  const currentHoverKey = hoveredState?.modeKey || hoveredMode || null
  const highlightKey = currentHoverKey || focusedMode || null
  const activeKey =
    highlightKey ||
    orderedOptions.find((o) => o.recommended)?.key ||
    orderedOptions[0]?.key

  const inspectedOption = orderedOptions.find((o) => o.key === activeKey) || orderedOptions[0]
  if (!inspectedOption) return null

  const inspectedMeta = MODE_META[inspectedOption.key] || MODE_META.car
  const inspectedPm25 = parsePm25(inspectedOption.aqi_risk)
  const inspectedPenalty = computeDssPenalty(inspectedOption)
  const lockedMeta = focusedMode ? MODE_META[focusedMode] : null

  return (
    <div
      ref={containerRef}
      className="relative rounded-3xl bg-slate-950/85 border border-slate-800/90 shadow-2xl overflow-hidden"
    >
      {/* Top Control Bar */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-slate-800/80 bg-slate-950/80 backdrop-blur-md">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-sky-500/10 border border-sky-500/30 text-sky-300 font-mono text-[11px] font-bold">
            <Sparkles className="w-3.5 h-3.5 text-sky-400" />
            {liteMode ? '2.5D TRADE-OFF STAGE (LITE)' : '3D TRADE-OFF STAGE'}
          </span>
          <span className="hidden sm:inline text-xs text-slate-400">
            Hover untuk sorot • Klik moda untuk fokus &amp; zoom
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { key: 'all', label: 'Semua' },
            ...METRIC_CONFIG.map((m) => ({ key: m.key, label: m.short, color: m.color })),
          ].map((item) => {
            const active = activeMetric === item.key
            return (
              <button
                type="button"
                key={item.key}
                onClick={() => setActiveMetric(item.key)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold transition cursor-pointer border ${
                  active
                    ? 'bg-sky-500/20 text-white border-sky-400/60'
                    : 'bg-slate-900/80 text-slate-400 border-slate-800 hover:text-slate-200'
                }`}
              >
                {item.color && (
                  <span
                    className="w-2 h-2 rounded-full"
                    style={{ backgroundColor: item.color }}
                  />
                )}
                {item.label}
              </button>
            )
          })}

          {focusedMode && onResetFocus && (
            <button
              type="button"
              onClick={onResetFocus}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-mono bg-sky-500/15 text-sky-300 border border-sky-400/40 hover:bg-sky-500/25 transition cursor-pointer"
              title="Kembali ke panorama 3 moda"
            >
              <RotateCcw className="w-3 h-3" />
              Reset View
            </button>
          )}

          {shouldMountCanvas && (
            <button
              type="button"
              onClick={() => setAutoRotate((prev) => !prev)}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-mono border transition cursor-pointer ${
                autoRotate && !focusedMode
                  ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35'
                  : 'bg-slate-900 text-slate-400 border-slate-800'
              }`}
              title="Toggle Auto-Orbit"
            >
              <RotateCw className={`w-3 h-3 ${autoRotate && !focusedMode ? 'animate-spin' : ''}`} style={{ animationDuration: '6s' }} />
              Orbit
            </button>
          )}
        </div>
      </div>

      {/* 3D WebGL Stage (Unmounts completely offscreen or in Lite Mode) */}
      {!shouldMountCanvas ? (
        <Css25DFallbackStage
          orderedOptions={orderedOptions}
          activeMetric={activeMetric}
          focusedKey={focusedMode}
          hoveredKey={currentHoverKey}
          onHoverMode={onHoverMode}
          onSelectMode={onSelectMode}
        />
      ) : (
        <SceneErrorBoundary
          fallback={
            <Css25DFallbackStage
              orderedOptions={orderedOptions}
              activeMetric={activeMetric}
              focusedKey={focusedMode}
              hoveredKey={currentHoverKey}
              onHoverMode={onHoverMode}
              onSelectMode={onSelectMode}
            />
          }
        >
          <div className="relative h-[330px] sm:h-[390px] w-full">
            <Canvas
              dpr={[1, 1.2]}
              shadows={false}
              frameloop={shouldAnimate ? 'always' : 'never'}
              camera={{ position: [0, 5.4, 11.4], fov: 36, near: 0.5, far: 70 }}
              gl={{
                antialias: false,
                powerPreference: 'high-performance',
                alpha: false,
                stencil: false,
                depth: true,
              }}
            >
              <SceneDisposer />
              <color attach="background" args={['#020617']} />
              <fog attach="fog" args={['#020617', 14, 34]} />

              <ambientLight intensity={0.7} />
              <hemisphereLight args={['#38bdf8', '#020617', 0.8]} />
              <directionalLight position={[8, 14, 10]} intensity={1.25} color="#bae6fd" />
              <directionalLight position={[-8, 8, -8]} intensity={0.55} color="#818cf8" />

              <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.2, 0]}>
                <planeGeometry args={[28, 16]} />
                <meshStandardMaterial color="#020617" roughness={0.95} />
              </mesh>
              <gridHelper args={[22, 20, '#0f2942', '#09152b']} position={[0, -0.19, 0]} />

              {orderedOptions.map((opt) => {
                const isModeHovered = currentHoverKey === opt.key
                const isModeFocused = focusedMode === opt.key
                const otherModeDimmed = Boolean(highlightKey && highlightKey !== opt.key)
                return (
                  <ModeStation3D
                    key={opt.key}
                    option={opt}
                    normalizedMetrics={normalizedByMode[opt.key] || {}}
                    activeMetric={activeMetric}
                    isFocused={isModeFocused}
                    isModeHovered={isModeHovered}
                    otherModeDimmed={otherModeDimmed}
                    hoveredMetricKey={hoveredState?.metricKey || null}
                    onHover={(modeKey, metricKey) => {
                      setHoveredState({ modeKey, metricKey })
                      if (onHoverMode) onHoverMode(modeKey)
                    }}
                    onLeave={() => {
                      setHoveredState(null)
                      if (onHoverMode) onHoverMode(null)
                    }}
                    onSelect={(modeKey) => {
                      if (onSelectMode) onSelectMode(modeKey)
                    }}
                  />
                )
              })}

              <CameraFocusController lockedX={lockedMeta ? lockedMeta.x : null} controlsRef={controlsRef} />

              <OrbitControls
                ref={controlsRef}
                enableZoom={false}
                enablePan={false}
                minPolarAngle={Math.PI / 6}
                maxPolarAngle={Math.PI / 2.25}
                autoRotate={shouldAnimate && autoRotate && !hoveredState && !focusedMode}
                autoRotateSpeed={0.6}
              />
            </Canvas>
          </div>
        </SceneErrorBoundary>
      )}

      {/* Bottom Live Inspector HUD */}
      <div className="relative z-10 px-4 py-3 border-t border-slate-800/80 bg-slate-950/90 backdrop-blur-md flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className={`px-2.5 py-1 rounded-lg border text-xs font-bold ${inspectedMeta.badge}`}>
            {inspectedOption.mode}
          </span>
          {inspectedOption.recommended && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-400/40 text-emerald-300 text-[11px] font-bold">
              <Crown className="w-3.5 h-3.5" /> Penalti DSS Terendah ({inspectedPenalty})
            </span>
          )}
          {focusedMode === inspectedOption.key && (
            <span className="px-2 py-0.5 rounded-md bg-indigo-500/20 border border-indigo-400/40 text-indigo-200 font-mono text-[10px] font-semibold">
              FOKUS TERKUNCI
            </span>
          )}
          {inspectedOption.is_selected && (
            <span className="px-2 py-0.5 rounded-md bg-sky-500/15 border border-sky-400/35 text-sky-300 font-mono text-[10px] font-semibold">
              PILIHAN ANDA
            </span>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 sm:gap-3 text-xs font-mono">
          <div className={`px-2.5 py-1.5 rounded-xl bg-slate-900/90 border ${hoveredState?.metricKey === 'duration' ? 'border-sky-400' : 'border-slate-800'}`}>
            <span className="block text-[10px] text-slate-400">Waktu</span>
            <strong className="text-sky-300">{formatDurationCompact(inspectedOption.duration_min)}</strong>
          </div>
          <div className={`px-2.5 py-1.5 rounded-xl bg-slate-900/90 border ${hoveredState?.metricKey === 'p_late' ? 'border-rose-400' : 'border-slate-800'}`}>
            <span className="block text-[10px] text-slate-400">Risiko Telat</span>
            <strong className="text-rose-300">{Math.round(inspectedOption.p_late * 100)}%</strong>
          </div>
          <div className={`px-2.5 py-1.5 rounded-xl bg-slate-900/90 border ${hoveredState?.metricKey === 'co2' ? 'border-amber-400' : 'border-slate-800'}`}>
            <span className="block text-[10px] text-slate-400">Emisi CO₂</span>
            <strong className="text-amber-300">
              {inspectedOption.co2_grams > 1000
                ? `${(inspectedOption.co2_grams / 1000).toFixed(2)} kg`
                : `${Math.round(inspectedOption.co2_grams)} g`}
            </strong>
          </div>
          <div className={`px-2.5 py-1.5 rounded-xl bg-slate-900/90 border ${hoveredState?.metricKey === 'pm25' ? 'border-violet-400' : 'border-slate-800'}`}>
            <span className="block text-[10px] text-slate-400">PM2.5</span>
            <strong className="text-violet-300">{inspectedPm25.toFixed(1)} µg/m³</strong>
          </div>
          <div className="px-2.5 py-1.5 rounded-xl bg-slate-900/90 border border-slate-800 col-span-2 sm:col-span-1">
            <span className="block text-[10px] text-slate-400">Skor Penalti</span>
            <strong className="text-emerald-300">{inspectedPenalty}</strong>
          </div>
        </div>
      </div>
    </div>
  )
}
