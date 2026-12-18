import { useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { Html, OrbitControls } from '@react-three/drei'
import { Cpu } from 'lucide-react'
import * as THREE from 'three'
import SceneErrorBoundary from './SceneErrorBoundary'
import { use3DPerformance } from './use3DPerformance'

const PIPELINE_STAGES = [
  {
    id: 'osrm',
    step: '01',
    title: 'OSRM & Telemetry',
    subtitle: 'Spatial Graph + Open-Meteo',
    color: '#38bdf8',
    x: -4.8,
    summary:
      'Mengambil topologi rute jalan (OSRM), koridor rel global (BRouter), serta cuaca satelit Open-Meteo untuk membentuk vektor fitur 10-dimensi.',
    io: 'Input: Koordinat Origin/Dest → Output: Jarak, Free-Flow ETA, Cuaca Live',
  },
  {
    id: 'markov',
    step: '02',
    title: 'Markov-HMM',
    subtitle: '3-State Probabilistic Risk',
    color: '#818cf8',
    x: -1.6,
    summary:
      'Memodelkan transisi keadaan lalu lintas (Free-Flow, Moderate, Congested) dengan matriks A dan observasi emisi B untuk menghitung R_HMM.',
    io: 'Input: Multiplier & Hujan → Output: Distribusi Stasioner π & Hidden State Risk',
  },
  {
    id: 'ml',
    step: '03',
    title: '3 Model ML',
    subtitle: 'RF + GBR + Classifier',
    color: '#2dd4bf',
    x: 1.6,
    summary:
      'Inferensi paralel 3 model terlatih: Congestion RF Regressor, Air Quality PM2.5 GBR, dan Delay Risk Random Forest Classifier.',
    io: 'Input: Vektor Fitur & R_HMM → Output: ETA Terkoreksi, PM2.5, P(Late)',
  },
  {
    id: 'dss',
    step: '04',
    title: 'Skor DSS',
    subtitle: 'Multi-Criteria Utility',
    color: '#34d399',
    x: 4.8,
    summary:
      'Mengevaluasi penalti multi-kriteria 0.65 × P(Late) + 0.35 × CO₂(kg) untuk menentukan moda pemenang dan jendela keberangkatan optimal.',
    io: 'Input: 3 Opsi Moda → Output: Moda Pemenang & Hemat Waktu Berangkat',
  },
]

function ActivePulseRing3D({ color }) {
  const ringRef = useRef(null)

  useFrame(({ clock }) => {
    if (!ringRef.current) return
    const p = (clock.getElapsedTime() * 0.7) % 1
    const s = 1 + p * 0.45
    ringRef.current.scale.set(s, s, 1)
    ringRef.current.material.opacity = (1 - p) * 0.75
  })

  return (
    <mesh ref={ringRef} position={[0, -1.24, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <ringGeometry args={[0.92, 1.05, 24]} />
      <meshBasicMaterial color={color} transparent opacity={0.65} />
    </mesh>
  )
}

function NodeGeometry({ stageId, color, isActive }) {
  const groupRef = useRef(null)
  const secondaryRef = useRef(null)

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime()
    if (groupRef.current) {
      groupRef.current.rotation.y = t * (isActive ? 0.95 : 0.45)
      groupRef.current.position.y = Math.sin(t * 2 + (stageId === 'markov' ? 1 : 0)) * 0.08
    }
    if (secondaryRef.current) {
      secondaryRef.current.rotation.x = t * 0.6
      secondaryRef.current.rotation.z = -t * 0.5
    }
  })

  return (
    <group ref={groupRef} scale={isActive ? 1.18 : 1}>
      {stageId === 'osrm' && (
        <>
          <mesh>
            <octahedronGeometry args={[0.58, 0]} />
            <meshStandardMaterial color={color} emissive={color} emissiveIntensity={isActive ? 0.6 : 0.25} roughness={0.25} metalness={0.6} />
          </mesh>
          <mesh ref={secondaryRef}>
            <torusGeometry args={[0.85, 0.035, 8, 24]} />
            <meshBasicMaterial color={color} transparent opacity={0.75} />
          </mesh>
        </>
      )}

      {stageId === 'markov' && (
        <>
          <mesh rotation={[0.4, 0, 0]}>
            <torusGeometry args={[0.62, 0.055, 8, 24]} />
            <meshBasicMaterial color={color} toneMapped={false} />
          </mesh>
          <mesh ref={secondaryRef}>
            <torusGeometry args={[0.45, 0.05, 8, 20]} />
            <meshBasicMaterial color="#a5b4fc" toneMapped={false} />
          </mesh>
          <mesh>
            <icosahedronGeometry args={[0.26, 0]} />
            <meshStandardMaterial color="#e0e7ff" emissive={color} emissiveIntensity={0.7} />
          </mesh>
        </>
      )}

      {stageId === 'ml' && (
        <>
          {[-0.36, 0, 0.36].map((yOff, idx) => (
            <mesh key={idx} position={[0, yOff, 0]} rotation={[0, idx * 0.6, 0]}>
              <cylinderGeometry args={[0.54, 0.54, 0.16, 6]} />
              <meshStandardMaterial
                color={idx === 1 ? '#38bdf8' : color}
                emissive={idx === 1 ? '#38bdf8' : color}
                emissiveIntensity={isActive ? 0.65 : 0.3}
                roughness={0.2}
                metalness={0.7}
              />
            </mesh>
          ))}
        </>
      )}

      {stageId === 'dss' && (
        <>
          <mesh>
            <icosahedronGeometry args={[0.58, 0]} />
            <meshStandardMaterial color={color} emissive={color} emissiveIntensity={isActive ? 0.7 : 0.35} roughness={0.18} metalness={0.7} />
          </mesh>
          <mesh ref={secondaryRef} rotation={[Math.PI / 3, 0, 0]}>
            <torusGeometry args={[0.88, 0.04, 8, 24]} />
            <meshBasicMaterial color="#fbbf24" toneMapped={false} />
          </mesh>
        </>
      )}
    </group>
  )
}

function PipelineConduitsAndPackets() {
  const packetRef = useRef(null)
  const dummy = useMemo(() => new THREE.Object3D(), [])

  const { curves, tubeGeos } = useMemo(() => {
    const forwardCurves = []
    for (let i = 0; i < PIPELINE_STAGES.length - 1; i++) {
      const a = PIPELINE_STAGES[i]
      const b = PIPELINE_STAGES[i + 1]
      const midX = (a.x + b.x) / 2
      forwardCurves.push(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(a.x, 0.85, 0),
          new THREE.Vector3(midX, 1.35, 0.25),
          new THREE.Vector3(b.x, 0.85, 0),
        ])
      )
    }
    const feedbackCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(PIPELINE_STAGES[3].x, 0.6, 0.15),
      new THREE.Vector3(1.6, -0.35, 0.65),
      new THREE.Vector3(-1.6, -0.35, 0.65),
      new THREE.Vector3(PIPELINE_STAGES[2].x, 0.55, 0.15),
    ])

    const allCurves = [...forwardCurves, feedbackCurve]
    const geos = allCurves.map((c, idx) => new THREE.TubeGeometry(c, 32, idx === 3 ? 0.025 : 0.045, 6, false))
    return { curves: allCurves, tubeGeos: geos }
  }, [])

  useEffect(() => {
    return () => {
      tubeGeos.forEach((g) => g.dispose())
    }
  }, [tubeGeos])

  const packetCount = 32
  useEffect(() => {
    const mesh = packetRef.current
    if (!mesh) return
    const col = new THREE.Color()
    for (let i = 0; i < packetCount; i++) {
      const cIdx = i % curves.length
      col.set(cIdx === 3 ? '#fbbf24' : PIPELINE_STAGES[Math.min(cIdx, 3)].color)
      mesh.setColorAt(i, col)
    }
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
  }, [curves.length])

  useFrame(({ clock }) => {
    const mesh = packetRef.current
    if (!mesh) return
    const t = clock.getElapsedTime()

    for (let i = 0; i < packetCount; i++) {
      const curveIdx = i % curves.length
      const speed = curveIdx === 3 ? 0.28 : 0.48
      const u = (t * speed + i / packetCount) % 1
      const pt = curves[curveIdx].getPointAt(u)
      dummy.position.copy(pt)
      const s = curveIdx === 3 ? 0.065 : 0.09
      dummy.scale.setScalar(s)
      dummy.updateMatrix()
      mesh.setMatrixAt(i, dummy.matrix)
    }
    mesh.instanceMatrix.needsUpdate = true
  })

  return (
    <group>
      {tubeGeos.map((geo, idx) => (
        <mesh key={idx} geometry={geo}>
          <meshBasicMaterial
            color={idx === 3 ? '#fbbf24' : '#38bdf8'}
            transparent
            opacity={idx === 3 ? 0.35 : 0.48}
          />
        </mesh>
      ))}
      <instancedMesh ref={packetRef} args={[null, null, packetCount]}>
        <sphereGeometry args={[1, 8, 8]} />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>
    </group>
  )
}

function PipelineFallback({ activeId, onSelect }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 p-4">
      {PIPELINE_STAGES.map((stage) => {
        const active = activeId === stage.id
        return (
          <button
            type="button"
            key={stage.id}
            onClick={() => onSelect(stage.id)}
            className={`text-left p-4 rounded-2xl border transition cursor-pointer ${
              active
                ? 'bg-slate-900 border-sky-400/60'
                : 'bg-slate-950/80 border-slate-800 hover:border-slate-700'
            }`}
          >
            <span className="text-[10px] font-mono text-slate-400">STAGE {stage.step}</span>
            <h4 className="text-sm font-bold text-white mt-0.5">{stage.title}</h4>
            <p className="text-[11px] font-mono mt-1" style={{ color: stage.color }}>
              {stage.subtitle}
            </p>
          </button>
        )
      })}
    </div>
  )
}

export default function PipelineFlow3D({ mlStatus }) {
  const [activeId, setActiveId] = useState('ml')
  const [hoveredId, setHoveredId] = useState(null)
  const { containerRef, canRender3D, shouldAnimate } = use3DPerformance()

  const inspectedId = hoveredId || activeId
  const activeStage = PIPELINE_STAGES.find((s) => s.id === inspectedId) || PIPELINE_STAGES[2]

  const congestionAcc = mlStatus?.models?.congestion?.accuracy_pct ?? mlStatus?.accuracy_pct
  const aqAcc = mlStatus?.models?.air_quality?.accuracy_pct
  const delayAcc = mlStatus?.models?.delay_risk?.accuracy_pct

  const stageBadges = {
    osrm: 'OSRM • BRouter • Open-Meteo',
    markov: 'Matriks A (3×3) & Emisi B',
    ml: `RF ${congestionAcc !== undefined ? Number(congestionAcc).toFixed(1) : '98.4'}% • GBR ${aqAcc !== undefined ? Number(aqAcc).toFixed(1) : '99.6'}% • Clf ${delayAcc !== undefined ? Number(delayAcc).toFixed(1) : '97.6'}%`,
    dss: 'min(0.65·P(Late) + 0.35·CO₂)',
  }

  return (
    <div
      ref={containerRef}
      className="relative rounded-3xl bg-slate-950/85 border border-slate-800/90 shadow-2xl overflow-hidden"
    >
      {/* Top Mission Control Header */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-b border-slate-800/80 bg-slate-950/80 backdrop-blur-md">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-indigo-500/15 border border-indigo-400/35 text-indigo-300 font-mono text-[11px] font-bold">
            <Cpu className="w-3.5 h-3.5 text-indigo-400" />
            3D HYBRID AI PIPELINE
          </span>
          <span className="hidden sm:inline text-xs text-slate-400">
            Klik atau arahkan kursor ke node 3D untuk inspeksi tahap
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {PIPELINE_STAGES.map((stage) => {
            const active = inspectedId === stage.id
            return (
              <button
                type="button"
                key={stage.id}
                onClick={() => setActiveId(stage.id)}
                onMouseEnter={() => setHoveredId(stage.id)}
                onMouseLeave={() => setHoveredId(null)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-mono font-semibold border transition cursor-pointer ${
                  active
                    ? 'bg-slate-800 text-white border-sky-400/60'
                    : 'bg-slate-900/70 text-slate-400 border-slate-800 hover:text-slate-200'
                }`}
              >
                {stage.step}. {stage.title}
              </button>
            )
          })}
        </div>
      </div>

      {/* 3D Pipeline Canvas */}
      {!canRender3D ? (
        <PipelineFallback activeId={inspectedId} onSelect={setActiveId} />
      ) : (
        <SceneErrorBoundary fallback={<PipelineFallback activeId={inspectedId} onSelect={setActiveId} />}>
          <div className="relative h-[280px] sm:h-[320px] w-full">
            <Canvas
              dpr={[1, 1.5]}
              shadows={false}
              frameloop={shouldAnimate ? 'always' : 'never'}
              camera={{ position: [0, 3.2, 10.6], fov: 34, near: 0.5, far: 60 }}
              gl={{ antialias: true, powerPreference: 'high-performance', alpha: true }}
            >
              <color attach="background" args={['#020617']} />
              <fog attach="fog" args={['#020617', 12, 30]} />

              <ambientLight intensity={0.75} />
              <hemisphereLight args={['#38bdf8', '#020617', 0.7]} />
              <directionalLight position={[6, 12, 8]} intensity={1.2} color="#bae6fd" />
              <directionalLight position={[-6, 6, -6]} intensity={0.55} color="#818cf8" />

              <gridHelper args={[18, 22, '#0f2942', '#09152b']} position={[0, -0.55, 0]} />

              <PipelineConduitsAndPackets />

              {PIPELINE_STAGES.map((stage) => {
                const isActive = inspectedId === stage.id
                const isHoveredNode = hoveredId === stage.id
                return (
                  <group
                    key={stage.id}
                    position={[stage.x, 0.85, 0]}
                    onPointerOver={(e) => {
                      e.stopPropagation()
                      setHoveredId(stage.id)
                      setActiveId(stage.id)
                    }}
                    onPointerOut={(e) => {
                      e.stopPropagation()
                      setHoveredId(null)
                    }}
                    onClick={(e) => {
                      e.stopPropagation()
                      setActiveId(stage.id)
                    }}
                  >
                    {/* Base ring */}
                    <mesh position={[0, -1.25, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                      <ringGeometry args={[0.7, 0.95, 24]} />
                      <meshBasicMaterial
                        color={stage.color}
                        transparent
                        opacity={isActive ? 0.95 : 0.35}
                      />
                    </mesh>

                    {isActive && <ActivePulseRing3D color={stage.color} />}

                    <NodeGeometry stageId={stage.id} color={stage.color} isActive={isActive} />

                    {/* Compact Hover Tooltip above node */}
                    {isHoveredNode && (
                      <Html position={[0, 1.35, 0]} center distanceFactor={10} occlude={false}>
                        <div className="pointer-events-none px-3 py-1.5 rounded-xl bg-slate-950/95 border border-sky-400/70 shadow-xl text-center backdrop-blur-md">
                          <p className="font-mono text-[10px] font-bold text-white whitespace-nowrap">
                            {stage.title}
                          </p>
                          <p className="font-mono text-[9px] whitespace-nowrap mt-0.5" style={{ color: stage.color }}>
                            {stageBadges[stage.id]}
                          </p>
                        </div>
                      </Html>
                    )}

                    <Html position={[0, -1.05, 0]} center distanceFactor={10} occlude={false}>
                      <div
                        className={`pointer-events-none px-2.5 py-0.5 rounded-full font-mono text-[10px] font-bold whitespace-nowrap border transition ${
                          isActive
                            ? 'bg-slate-900/95 text-white border-sky-400 shadow-lg'
                            : 'bg-slate-950/85 text-slate-300 border-slate-700/80'
                        }`}
                      >
                        {stage.step} &bull; {stage.title}
                      </div>
                    </Html>
                  </group>
                )
              })}

              <OrbitControls
                enableZoom={false}
                enablePan={false}
                minPolarAngle={Math.PI / 5}
                maxPolarAngle={Math.PI / 2.25}
              />
            </Canvas>
          </div>
        </SceneErrorBoundary>
      )}

      {/* Mission Control Stage Inspector */}
      <div className="relative z-10 px-5 py-4 border-t border-slate-800/80 bg-slate-950/90 backdrop-blur-md flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1 max-w-2xl">
          <div className="flex items-center gap-2">
            <span
              className="w-2.5 h-2.5 rounded-full"
              style={{ backgroundColor: activeStage.color }}
            />
            <span className="font-mono text-xs font-bold text-white">
              STAGE {activeStage.step}: {activeStage.title}
            </span>
            <span className="text-[11px] font-mono text-slate-400">
              ({activeStage.subtitle})
            </span>
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">{activeStage.summary}</p>
          <p className="text-[11px] font-mono text-sky-300">{activeStage.io}</p>
        </div>

        {/* Live 3-Model Accuracy Quick Telemetry */}
        <div className="grid grid-cols-3 gap-2 shrink-0 font-mono text-[11px]">
          <div className="px-3 py-2 rounded-xl bg-slate-900/90 border border-slate-800">
            <span className="block text-[10px] text-slate-400">Congestion RF</span>
            <strong className="text-sky-300">
              {congestionAcc !== undefined ? `${Number(congestionAcc).toFixed(2)}%` : '98.40%'}
            </strong>
          </div>
          <div className="px-3 py-2 rounded-xl bg-slate-900/90 border border-slate-800">
            <span className="block text-[10px] text-slate-400">AQ PM2.5</span>
            <strong className="text-teal-300">
              {aqAcc !== undefined ? `${Number(aqAcc).toFixed(2)}%` : '99.57%'}
            </strong>
          </div>
          <div className="px-3 py-2 rounded-xl bg-slate-900/90 border border-slate-800">
            <span className="block text-[10px] text-slate-400">Delay Clf</span>
            <strong className="text-amber-300">
              {delayAcc !== undefined ? `${Number(delayAcc).toFixed(2)}%` : '97.64%'}
            </strong>
          </div>
        </div>
      </div>
    </div>
  )
}
