import { useEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import SceneErrorBoundary from './SceneErrorBoundary'
import { use3DPerformance } from './use3DPerformance'

function seededRandom(seed) {
  let s = seed >>> 0
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 4294967296
  }
}

const CITY_BUILDINGS = (() => {
  const rand = seededRandom(202604)
  const items = []
  const gridRange = 7
  for (let gx = -gridRange; gx <= gridRange; gx++) {
    for (let gz = -gridRange; gz <= gridRange; gz++) {
      // Leave central Sudirman-Thamrin arterial highway, cross-corridor, and Monas plaza open
      if (Math.abs(gx) <= 1 || Math.abs(gz) <= 1) continue
      if (Math.abs(gx) < 2.8 && Math.abs(gz) < 2.8) continue
      if (rand() < 0.24) continue

      const x = gx * 2.05 + (rand() - 0.5) * 0.45
      const z = gz * 2.05 + (rand() - 0.5) * 0.45
      const distCenter = Math.hypot(x, z)
      const districtBoost = Math.max(0.35, 1.35 - distCenter / 18)
      const width = 0.72 + rand() * 0.75
      const depth = 0.72 + rand() * 0.75
      const height = (1.1 + rand() * 4.9) * districtBoost + (rand() > 0.88 ? 2.4 : 0)

      const paletteRoll = rand()
      let color = '#0f172a'
      let accent = '#38bdf8'
      if (paletteRoll > 0.75) {
        color = '#172554'
        accent = '#818cf8'
      } else if (paletteRoll > 0.5) {
        color = '#132a3e'
        accent = '#2dd4bf'
      } else if (paletteRoll > 0.25) {
        color = '#1e293b'
        accent = '#38bdf8'
      }

      items.push({ x, z, width, depth, height, color, accent })
    }
  }
  return items.slice(0, 112)
})()

const TRAFFIC_PARTICLES = (() => {
  const rand = seededRandom(88912)
  const items = []
  const lanes = [
    { axis: 'z', fixed: -0.75, dir: 1, color: '#38bdf8' },
    { axis: 'z', fixed: 0.75, dir: -1, color: '#38bdf8' },
    { axis: 'z', fixed: -0.35, dir: 1, color: '#fbbf24' },
    { axis: 'x', fixed: -0.75, dir: 1, color: '#2dd4bf' },
    { axis: 'x', fixed: 0.75, dir: -1, color: '#818cf8' },
    { axis: 'x', fixed: 0.35, dir: -1, color: '#f59e0b' },
  ]
  for (let i = 0; i < 72; i++) {
    const lane = lanes[i % lanes.length]
    items.push({
      axis: lane.axis,
      fixed: lane.fixed,
      dir: lane.dir,
      offset: (rand() - 0.5) * 32,
      speed: 2.8 + rand() * 3.8,
      length: 0.38 + rand() * 0.42,
      color: lane.color,
    })
  }
  return items
})()

function InstancedCitySkyline() {
  const buildingRef = useRef(null)
  const beaconRef = useRef(null)

  useEffect(() => {
    const bMesh = buildingRef.current
    const capMesh = beaconRef.current
    if (!bMesh || !capMesh) return

    const dummy = new THREE.Object3D()
    const color = new THREE.Color()

    CITY_BUILDINGS.forEach((b, i) => {
      dummy.position.set(b.x, b.height / 2, b.z)
      dummy.scale.set(b.width, b.height, b.depth)
      dummy.rotation.set(0, 0, 0)
      dummy.updateMatrix()
      bMesh.setMatrixAt(i, dummy.matrix)
      color.set(b.color)
      bMesh.setColorAt(i, color)

      dummy.position.set(b.x, b.height + 0.045, b.z)
      dummy.scale.set(b.width * 0.86, 0.08, b.depth * 0.86)
      dummy.updateMatrix()
      capMesh.setMatrixAt(i, dummy.matrix)
      color.set(b.accent)
      capMesh.setColorAt(i, color)
    })

    bMesh.instanceMatrix.needsUpdate = true
    if (bMesh.instanceColor) bMesh.instanceColor.needsUpdate = true
    capMesh.instanceMatrix.needsUpdate = true
    if (capMesh.instanceColor) capMesh.instanceColor.needsUpdate = true
  }, [])

  return (
    <group>
      <instancedMesh ref={buildingRef} args={[null, null, CITY_BUILDINGS.length]}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial roughness={0.55} metalness={0.35} />
      </instancedMesh>
      <instancedMesh ref={beaconRef} args={[null, null, CITY_BUILDINGS.length]}>
        <boxGeometry args={[1, 1, 1]} />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>
    </group>
  )
}

function MonasLandmark() {
  const flameRef = useRef(null)

  useFrame(({ clock }) => {
    if (!flameRef.current) return
    const t = clock.getElapsedTime()
    flameRef.current.rotation.y = t * 0.7
    const pulse = 1 + Math.sin(t * 2.5) * 0.08
    flameRef.current.scale.set(pulse, pulse * 1.15, pulse)
  })

  return (
    <group position={[-1.4, 0, -1.4]}>
      {/* Plaza ring */}
      <mesh position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.9, 1.35, 24]} />
        <meshBasicMaterial color="#38bdf8" transparent opacity={0.35} />
      </mesh>
      {/* Cup base */}
      <mesh position={[0, 0.25, 0]}>
        <boxGeometry args={[1.35, 0.5, 1.35]} />
        <meshStandardMaterial color="#1e293b" roughness={0.4} metalness={0.5} />
      </mesh>
      <mesh position={[0, 0.65, 0]}>
        <boxGeometry args={[0.85, 0.35, 0.85]} />
        <meshStandardMaterial color="#334155" roughness={0.35} metalness={0.5} />
      </mesh>
      {/* Obelisk shaft */}
      <mesh position={[0, 2.75, 0]}>
        <cylinderGeometry args={[0.14, 0.28, 3.9, 4]} />
        <meshStandardMaterial color="#e2e8f0" roughness={0.25} metalness={0.45} />
      </mesh>
      {/* Observation deck */}
      <mesh position={[0, 4.75, 0]}>
        <boxGeometry args={[0.42, 0.18, 0.42]} />
        <meshStandardMaterial color="#cbd5e1" roughness={0.3} metalness={0.6} />
      </mesh>
      {/* Golden Flame */}
      <mesh ref={flameRef} position={[0, 5.18, 0]}>
        <octahedronGeometry args={[0.24, 0]} />
        <meshBasicMaterial color="#fbbf24" toneMapped={false} />
      </mesh>
    </group>
  )
}

function KrlTrainMesh() {
  return (
    <>
      <mesh position={[0, 0, -0.58]}>
        <boxGeometry args={[0.26, 0.24, 0.5]} />
        <meshBasicMaterial color="#34d399" toneMapped={false} />
      </mesh>
      <mesh position={[0, 0, 0]}>
        <boxGeometry args={[0.26, 0.24, 0.5]} />
        <meshBasicMaterial color="#a7f3d0" toneMapped={false} />
      </mesh>
      <mesh position={[0, 0, 0.58]}>
        <boxGeometry args={[0.26, 0.24, 0.5]} />
        <meshBasicMaterial color="#34d399" toneMapped={false} />
      </mesh>
    </>
  )
}

function ElevatedKrlRail() {
  const train1Ref = useRef(null)
  const train2Ref = useRef(null)

  const { curve, tubeGeo, railGlowGeo, pillarPositions } = useMemo(() => {
    const pts = [
      new THREE.Vector3(-17, 1.65, -7.5),
      new THREE.Vector3(-7.5, 1.85, -3.2),
      new THREE.Vector3(0, 1.95, 1.2),
      new THREE.Vector3(7.5, 1.85, 4.2),
      new THREE.Vector3(17, 1.65, 7.8),
    ]
    const spline = new THREE.CatmullRomCurve3(pts)
    const deck = new THREE.TubeGeometry(spline, 48, 0.16, 6, false)
    const glow = new THREE.TubeGeometry(spline, 48, 0.055, 6, false)
    const pillars = [0.08, 0.24, 0.4, 0.58, 0.76, 0.92].map((u) => spline.getPointAt(u))
    return { curve: spline, tubeGeo: deck, railGlowGeo: glow, pillarPositions: pillars }
  }, [])

  useEffect(() => {
    return () => {
      tubeGeo.dispose()
      railGlowGeo.dispose()
    }
  }, [tubeGeo, railGlowGeo])

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime()
    const updateTrain = (group, progress) => {
      if (!group) return
      const u = ((progress % 1) + 1) % 1
      const pos = curve.getPointAt(u)
      const tangent = curve.getTangentAt(u)
      group.position.copy(pos).add(new THREE.Vector3(0, 0.24, 0))
      group.lookAt(pos.clone().add(tangent))
    }
    updateTrain(train1Ref.current, t * 0.055)
    updateTrain(train2Ref.current, t * 0.055 + 0.5)
  })

  return (
    <group>
      <mesh geometry={tubeGeo}>
        <meshStandardMaterial color="#1e293b" roughness={0.5} metalness={0.5} />
      </mesh>
      <mesh geometry={railGlowGeo} position={[0, 0.14, 0]}>
        <meshBasicMaterial color="#34d399" toneMapped={false} />
      </mesh>
      {pillarPositions.map((p, idx) => (
        <mesh key={idx} position={[p.x, p.y / 2, p.z]}>
          <cylinderGeometry args={[0.1, 0.14, p.y, 6]} />
          <meshStandardMaterial color="#334155" roughness={0.6} metalness={0.4} />
        </mesh>
      ))}
      <group ref={train1Ref}>
        <KrlTrainMesh />
      </group>
      <group ref={train2Ref}>
        <KrlTrainMesh />
      </group>
    </group>
  )
}

function TrafficFlowParticles() {
  const meshRef = useRef(null)
  const dummy = useMemo(() => new THREE.Object3D(), [])

  useEffect(() => {
    const mesh = meshRef.current
    if (!mesh) return
    const color = new THREE.Color()
    TRAFFIC_PARTICLES.forEach((p, idx) => {
      color.set(p.color)
      mesh.setColorAt(idx, color)
    })
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
  }, [])

  useFrame(({ clock }) => {
    const mesh = meshRef.current
    if (!mesh) return
    const t = clock.getElapsedTime()
    const span = 32
    const half = span / 2

    for (let i = 0; i < TRAFFIC_PARTICLES.length; i++) {
      const p = TRAFFIC_PARTICLES[i]
      const raw = p.offset + t * p.speed * p.dir
      const wrapped = ((((raw + half) % span) + span) % span) - half
      if (p.axis === 'z') {
        dummy.position.set(p.fixed, 0.08, wrapped)
        dummy.scale.set(0.08, 0.06, p.length)
      } else {
        dummy.position.set(wrapped, 0.08, p.fixed)
        dummy.scale.set(p.length, 0.06, 0.08)
      }
      dummy.updateMatrix()
      mesh.setMatrixAt(i, dummy.matrix)
    }
    mesh.instanceMatrix.needsUpdate = true
  })

  return (
    <instancedMesh ref={meshRef} args={[null, null, TRAFFIC_PARTICLES.length]}>
      <boxGeometry args={[1, 1, 1]} />
      <meshBasicMaterial toneMapped={false} />
    </instancedMesh>
  )
}

function HighwayCorridors() {
  return (
    <group>
      {/* Ground plane */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]}>
        <planeGeometry args={[56, 56]} />
        <meshStandardMaterial color="#020617" roughness={0.95} metalness={0.1} />
      </mesh>
      <gridHelper args={[44, 34, '#0f2942', '#09152b']} position={[0, 0.005, 0]} />

      {/* Sudirman-Thamrin arterial Z-axis */}
      <mesh position={[0, 0.015, 0]}>
        <boxGeometry args={[2.1, 0.02, 36]} />
        <meshStandardMaterial color="#0b1324" roughness={0.8} />
      </mesh>
      <mesh position={[-1.02, 0.03, 0]}>
        <boxGeometry args={[0.045, 0.02, 36]} />
        <meshBasicMaterial color="#0ea5e9" transparent opacity={0.6} />
      </mesh>
      <mesh position={[1.02, 0.03, 0]}>
        <boxGeometry args={[0.045, 0.02, 36]} />
        <meshBasicMaterial color="#0ea5e9" transparent opacity={0.6} />
      </mesh>

      {/* Cross arterial X-axis */}
      <mesh position={[0, 0.012, 0]}>
        <boxGeometry args={[36, 0.02, 2.1]} />
        <meshStandardMaterial color="#0b1324" roughness={0.8} />
      </mesh>
      <mesh position={[0, 0.028, -1.02]}>
        <boxGeometry args={[36, 0.02, 0.045]} />
        <meshBasicMaterial color="#6366f1" transparent opacity={0.55} />
      </mesh>
      <mesh position={[0, 0.028, 1.02]}>
        <boxGeometry args={[36, 0.02, 0.045]} />
        <meshBasicMaterial color="#6366f1" transparent opacity={0.55} />
      </mesh>
    </group>
  )
}

function ElevatedRoutePulses() {
  const pulseRef = useRef(null)
  const dummy = useMemo(() => new THREE.Object3D(), [])

  const { curves, tubeGeos } = useMemo(() => {
    const arc1 = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-15, 2.8, 7),
      new THREE.Vector3(-5, 5.2, 2),
      new THREE.Vector3(4, 4.8, -3),
      new THREE.Vector3(15, 2.6, -8),
    ])
    const arc2 = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-14, 3.2, -9),
      new THREE.Vector3(-4, 5.6, -1),
      new THREE.Vector3(5, 5.0, 4),
      new THREE.Vector3(14, 2.9, 9),
    ])
    const list = [arc1, arc2]
    const geos = list.map((c) => new THREE.TubeGeometry(c, 40, 0.03, 5, false))
    return { curves: list, tubeGeos: geos }
  }, [])

  useEffect(() => {
    return () => {
      tubeGeos.forEach((g) => g.dispose())
    }
  }, [tubeGeos])

  const count = 24
  useEffect(() => {
    const mesh = pulseRef.current
    if (!mesh) return
    const col = new THREE.Color()
    for (let i = 0; i < count; i++) {
      col.set(i % 2 === 0 ? '#38bdf8' : '#a5b4fc')
      mesh.setColorAt(i, col)
    }
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
  }, [])

  useFrame(({ clock }) => {
    const mesh = pulseRef.current
    if (!mesh) return
    const t = clock.getElapsedTime()
    for (let i = 0; i < count; i++) {
      const cIdx = i % curves.length
      const u = (t * 0.16 + i / count) % 1
      const pt = curves[cIdx].getPointAt(u)
      dummy.position.copy(pt)
      dummy.scale.setScalar(0.11)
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
            color={idx === 0 ? '#0ea5e9' : '#818cf8'}
            transparent
            opacity={0.26}
          />
        </mesh>
      ))}
      <instancedMesh ref={pulseRef} args={[null, null, count]}>
        <sphereGeometry args={[1, 8, 8]} />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>
    </group>
  )
}

function ParallaxCameraRig({ pointerRef, scrollRef }) {
  const targetLook = useMemo(() => new THREE.Vector3(0, 1.4, 0), [])

  useFrame((state) => {
    const cam = state.camera
    const t = state.clock.getElapsedTime()
    const px = pointerRef.current.x
    const py = pointerRef.current.y
    const sp = scrollRef.current

    const desiredX = 14.5 + px * 2.8 - sp * 1.8 + Math.sin(t * 0.22) * 0.9
    const desiredY = 10.6 - py * 1.4 + sp * 4.4 + Math.cos(t * 0.18) * 0.35
    const desiredZ = 14.5 - px * 2.2 + sp * 3.6 + Math.cos(t * 0.22) * 0.9

    cam.position.x += (desiredX - cam.position.x) * 0.045
    cam.position.y += (desiredY - cam.position.y) * 0.045
    cam.position.z += (desiredZ - cam.position.z) * 0.045
    targetLook.set(0, 1.4 - sp * 1.1, 0)
    cam.lookAt(targetLook)
  })

  return null
}

function StaticCssCityFallback() {
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none bg-slate-950">
      <div
        className="absolute inset-0 opacity-30"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(56,189,248,0.16) 1px, transparent 1px), linear-gradient(to bottom, rgba(56,189,248,0.16) 1px, transparent 1px)',
          backgroundSize: '48px 48px',
          transform: 'perspective(700px) rotateX(62deg) translateY(15%) scale(1.4)',
          transformOrigin: 'center bottom',
        }}
      />
      <div className="absolute top-1/3 left-1/2 -translate-x-1/2 w-[480px] h-[220px] rounded-full bg-sky-500/15 blur-[110px]" />
      <div className="absolute bottom-1/4 left-1/3 w-[340px] h-[160px] rounded-full bg-emerald-500/10 blur-[100px]" />
    </div>
  )
}

export default function HeroCityScene({ paused = false, className = '' }) {
  const pointerRef = useRef({ x: 0, y: 0 })
  const scrollRef = useRef(0)
  const { containerRef, canRender3D, shouldAnimate } = use3DPerformance({
    forceStatic: paused,
  })

  useEffect(() => {
    if (!canRender3D || typeof window === 'undefined') return undefined
    const handlePointerMove = (event) => {
      const nx = (event.clientX / window.innerWidth) * 2 - 1
      const ny = (event.clientY / window.innerHeight) * 2 - 1
      pointerRef.current.x = Math.max(-1, Math.min(1, nx))
      pointerRef.current.y = Math.max(-1, Math.min(1, ny))
    }
    const handleScroll = () => {
      const h = Math.max(1, window.innerHeight)
      scrollRef.current = Math.min(1, Math.max(0, window.scrollY / h))
    }
    handleScroll()
    window.addEventListener('pointermove', handlePointerMove, { passive: true })
    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => {
      window.removeEventListener('pointermove', handlePointerMove)
      window.removeEventListener('scroll', handleScroll)
    }
  }, [canRender3D])

  return (
    <div ref={containerRef} className={`absolute inset-0 overflow-hidden ${className}`}>
      {!canRender3D ? (
        <StaticCssCityFallback />
      ) : (
        <SceneErrorBoundary fallback={<StaticCssCityFallback />}>
          <Canvas
            dpr={[1, 1.5]}
            shadows={false}
            frameloop={shouldAnimate ? 'always' : 'never'}
            camera={{ position: [14.5, 10.6, 14.5], fov: 38, near: 0.5, far: 100 }}
            gl={{ antialias: true, powerPreference: 'high-performance', alpha: true }}
            style={{ pointerEvents: 'none' }}
          >
            <color attach="background" args={['#020617']} />
            <fog attach="fog" args={['#020617', 16, 42]} />

            <ambientLight intensity={0.6} />
            <hemisphereLight args={['#38bdf8', '#020617', 0.7]} />
            <directionalLight position={[12, 18, 10]} intensity={1.15} color="#7dd3fc" />
            <directionalLight position={[-12, 10, -10]} intensity={0.6} color="#818cf8" />

            <HighwayCorridors />
            <InstancedCitySkyline />
            <MonasLandmark />
            <ElevatedKrlRail />
            <ElevatedRoutePulses />
            <TrafficFlowParticles />
            <ParallaxCameraRig pointerRef={pointerRef} scrollRef={scrollRef} />
          </Canvas>
        </SceneErrorBoundary>
      )}
    </div>
  )
}
