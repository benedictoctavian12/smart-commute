import { useEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import SceneErrorBoundary from './SceneErrorBoundary'
import { disposeThreeScene, use3DPerformance } from './use3DPerformance'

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
  const gridRange = 5
  for (let gx = -gridRange; gx <= gridRange; gx++) {
    for (let gz = -gridRange; gz <= gridRange; gz++) {
      if (Math.abs(gx) <= 1 || Math.abs(gz) <= 1) continue
      if (Math.abs(gx) < 2.6 && Math.abs(gz) < 2.6) continue
      if (rand() < 0.42) continue

      const x = gx * 2.35 + (rand() - 0.5) * 0.35
      const z = gz * 2.35 + (rand() - 0.5) * 0.35
      const distCenter = Math.hypot(x, z)
      const districtBoost = Math.max(0.4, 1.3 - distCenter / 18)
      const width = 0.85 + rand() * 0.65
      const depth = 0.85 + rand() * 0.65
      const height = (1.1 + rand() * 4.4) * districtBoost + (rand() > 0.88 ? 2.0 : 0)

      const paletteRoll = rand()
      let color = '#0f172a'
      let accent = '#38bdf8'
      if (paletteRoll > 0.72) {
        color = '#172554'
        accent = '#818cf8'
      } else if (paletteRoll > 0.45) {
        color = '#132a3e'
        accent = '#2dd4bf'
      }

      items.push({ x, z, width, depth, height, color, accent })
    }
  }
  return items.slice(0, 36)
})()

const TRAFFIC_PARTICLES = (() => {
  const rand = seededRandom(88912)
  const items = []
  const lanes = [
    { axis: 'z', fixed: -0.75, dir: 1, color: '#38bdf8' },
    { axis: 'z', fixed: 0.75, dir: -1, color: '#38bdf8' },
    { axis: 'x', fixed: -0.75, dir: 1, color: '#2dd4bf' },
    { axis: 'x', fixed: 0.75, dir: -1, color: '#818cf8' },
  ]
  for (let i = 0; i < 20; i++) {
    const lane = lanes[i % lanes.length]
    items.push({
      axis: lane.axis,
      fixed: lane.fixed,
      dir: lane.dir,
      offset: (rand() - 0.5) * 26,
      speed: 2.6 + rand() * 3.0,
      length: 0.45 + rand() * 0.35,
      color: lane.color,
    })
  }
  return items
})()

function SceneDisposer() {
  const { scene, gl } = useThree()
  useEffect(() => {
    return () => {
      disposeThreeScene(scene, gl)
    }
  }, [scene, gl])
  return null
}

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
        <meshStandardMaterial roughness={0.6} metalness={0.3} />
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
  })

  return (
    <group position={[-1.4, 0, -1.4]}>
      <mesh position={[0, 0.25, 0]}>
        <boxGeometry args={[1.3, 0.5, 1.3]} />
        <meshStandardMaterial color="#1e293b" roughness={0.45} metalness={0.45} />
      </mesh>
      <mesh position={[0, 2.75, 0]}>
        <cylinderGeometry args={[0.14, 0.28, 4.1, 4]} />
        <meshStandardMaterial color="#e2e8f0" roughness={0.25} metalness={0.45} />
      </mesh>
      <mesh ref={flameRef} position={[0, 5.15, 0]}>
        <octahedronGeometry args={[0.24, 0]} />
        <meshBasicMaterial color="#fbbf24" toneMapped={false} />
      </mesh>
    </group>
  )
}

function ElevatedKrlRail() {
  const trainRef = useRef(null)

  const { curve, tubeGeo, railGlowGeo } = useMemo(() => {
    const pts = [
      new THREE.Vector3(-15, 1.65, -7),
      new THREE.Vector3(-6, 1.85, -2.5),
      new THREE.Vector3(0, 1.95, 1.2),
      new THREE.Vector3(7, 1.85, 4.0),
      new THREE.Vector3(15, 1.65, 7.2),
    ]
    const spline = new THREE.CatmullRomCurve3(pts)
    const deck = new THREE.TubeGeometry(spline, 22, 0.15, 5, false)
    const glow = new THREE.TubeGeometry(spline, 22, 0.05, 5, false)
    return { curve: spline, tubeGeo: deck, railGlowGeo: glow }
  }, [])

  useEffect(() => {
    return () => {
      tubeGeo.dispose()
      railGlowGeo.dispose()
    }
  }, [tubeGeo, railGlowGeo])

  const trainOffset = useMemo(() => new THREE.Vector3(0, 0.22, 0), [])
  const lookTarget = useMemo(() => new THREE.Vector3(), [])

  useFrame(({ clock }) => {
    const group = trainRef.current
    if (!group) return
    const u = ((clock.getElapsedTime() * 0.06) % 1 + 1) % 1
    const pos = curve.getPointAt(u)
    const tangent = curve.getTangentAt(u)
    group.position.copy(pos).add(trainOffset)
    lookTarget.copy(pos).add(tangent)
    group.lookAt(lookTarget)
  })

  return (
    <group>
      <mesh geometry={tubeGeo}>
        <meshStandardMaterial color="#1e293b" roughness={0.5} metalness={0.5} />
      </mesh>
      <mesh geometry={railGlowGeo} position={[0, 0.14, 0]}>
        <meshBasicMaterial color="#34d399" toneMapped={false} />
      </mesh>
      <group ref={trainRef}>
        <mesh position={[0, 0, -0.56]}>
          <boxGeometry args={[0.25, 0.22, 0.48]} />
          <meshBasicMaterial color="#34d399" toneMapped={false} />
        </mesh>
        <mesh position={[0, 0, 0]}>
          <boxGeometry args={[0.25, 0.22, 0.48]} />
          <meshBasicMaterial color="#a7f3d0" toneMapped={false} />
        </mesh>
        <mesh position={[0, 0, 0.56]}>
          <boxGeometry args={[0.25, 0.22, 0.48]} />
          <meshBasicMaterial color="#34d399" toneMapped={false} />
        </mesh>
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
    const span = 26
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
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]}>
        <planeGeometry args={[46, 46]} />
        <meshStandardMaterial color="#020617" roughness={0.95} metalness={0.1} />
      </mesh>
      <gridHelper args={[36, 20, '#0f2942', '#09152b']} position={[0, 0.005, 0]} />

      <mesh position={[0, 0.015, 0]}>
        <boxGeometry args={[2.0, 0.02, 30]} />
        <meshStandardMaterial color="#0b1324" roughness={0.8} />
      </mesh>
      <mesh position={[0, 0.012, 0]}>
        <boxGeometry args={[30, 0.02, 2.0]} />
        <meshStandardMaterial color="#0b1324" roughness={0.8} />
      </mesh>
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

    const desiredX = 14.5 + px * 2.4 - sp * 1.6 + Math.sin(t * 0.2) * 0.7
    const desiredY = 10.6 - py * 1.2 + sp * 4.0 + Math.cos(t * 0.16) * 0.3
    const desiredZ = 14.5 - px * 2.0 + sp * 3.2 + Math.cos(t * 0.2) * 0.7

    cam.position.x += (desiredX - cam.position.x) * 0.045
    cam.position.y += (desiredY - cam.position.y) * 0.045
    cam.position.z += (desiredZ - cam.position.z) * 0.045
    targetLook.set(0, 1.4 - sp * 1.0, 0)
    cam.lookAt(targetLook)
  })

  return null
}

function StaticCssCityFallback() {
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none bg-slate-950" />
  )
}

export default function HeroCityScene({ paused = false, className = '' }) {
  const pointerRef = useRef({ x: 0, y: 0 })
  const scrollRef = useRef(0)
  const { containerRef, shouldMountCanvas, shouldAnimate } = use3DPerformance({
    forceStatic: paused,
    rootMargin: '80px 0px',
  })

  useEffect(() => {
    if (!shouldMountCanvas || typeof window === 'undefined') return undefined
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
  }, [shouldMountCanvas])

  return (
    <div
      ref={containerRef}
      className={`absolute inset-0 overflow-hidden pointer-events-none touch-pan-y ${className}`}
      style={{ pointerEvents: 'none', touchAction: 'pan-y' }}
    >
      {!shouldMountCanvas ? (
        <StaticCssCityFallback />
      ) : (
        <SceneErrorBoundary fallback={<StaticCssCityFallback />}>
          <Canvas
            dpr={[1, 1.2]}
            shadows={false}
            frameloop={shouldAnimate ? 'always' : 'never'}
            camera={{ position: [14.5, 10.6, 14.5], fov: 38, near: 0.5, far: 80 }}
            gl={{
              antialias: false,
              powerPreference: 'high-performance',
              alpha: false,
              stencil: false,
              depth: true,
            }}
            className="pointer-events-none touch-pan-y"
            style={{ pointerEvents: 'none', touchAction: 'pan-y' }}
            onCreated={({ gl }) => {
              gl.domElement.style.pointerEvents = 'none'
              gl.domElement.style.touchAction = 'pan-y'
              if (gl.domElement.parentElement) {
                gl.domElement.parentElement.style.pointerEvents = 'none'
                gl.domElement.parentElement.style.touchAction = 'pan-y'
              }
            }}
          >
            <SceneDisposer />
            <color attach="background" args={['#020617']} />
            <fog attach="fog" args={['#020617', 16, 38]} />

            <ambientLight intensity={0.65} />
            <hemisphereLight args={['#38bdf8', '#020617', 0.7]} />
            <directionalLight position={[12, 18, 10]} intensity={1.1} color="#7dd3fc" />

            <HighwayCorridors />
            <InstancedCitySkyline />
            <MonasLandmark />
            <ElevatedKrlRail />
            <TrafficFlowParticles />
            <ParallaxCameraRig pointerRef={pointerRef} scrollRef={scrollRef} />
          </Canvas>
        </SceneErrorBoundary>
      )}
    </div>
  )
}
