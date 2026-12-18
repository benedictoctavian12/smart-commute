import { useState } from 'react'
import { CloudSun, Compass, Zap } from 'lucide-react'
import TiltCard3D from '../three/TiltCard3D'

const MODULES = [
  {
    id: '01',
    title: 'Simulator Multimoda',
    desc: 'Kombinasi rute motor, mobil, dan segmen rel stasiun transit secara global.',
    pill: 'OSRM + BRouter',
    Icon: Compass,
    glow: 'rgba(56, 189, 248, 0.28)',
    iconBox: 'bg-sky-500/15 text-sky-300 border-sky-400/35 shadow-sky-500/25',
    tagColor: 'text-sky-400',
    hoverBorder: 'hover:border-sky-400/50',
  },
  {
    id: '02',
    title: 'Telemetri Lingkungan',
    desc: 'Integrasi satelit cuaca waktu-nyata dan perhitungan estimasi jejak karbon CO₂ & PM2.5.',
    pill: 'Open-Meteo + AQ',
    Icon: CloudSun,
    glow: 'rgba(129, 140, 248, 0.28)',
    iconBox: 'bg-indigo-500/15 text-indigo-300 border-indigo-400/35 shadow-indigo-500/25',
    tagColor: 'text-indigo-400',
    hoverBorder: 'hover:border-indigo-400/50',
  },
  {
    id: '03',
    title: 'Analitik Driver Persona',
    desc: 'Penyesuaian kecepatan berdasar gaya berkendara dan buffer kemacetan puncak.',
    pill: 'Markov-HMM + RF',
    Icon: Zap,
    glow: 'rgba(251, 191, 36, 0.26)',
    iconBox: 'bg-amber-500/15 text-amber-300 border-amber-400/35 shadow-amber-500/25',
    tagColor: 'text-amber-400',
    hoverBorder: 'hover:border-amber-400/50',
  },
]

export default function ModuleGrid({ onStart, onNavigateMethodology }) {
  const [hoveredId, setHoveredId] = useState(null)

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4">
      {MODULES.map((mod) => {
        const isHovered = hoveredId === mod.id
        const IconComp = mod.Icon
        const handleClick =
          mod.id === '03' && onNavigateMethodology ? onNavigateMethodology : onStart

        return (
          <TiltCard3D
            key={mod.id}
            onClick={handleClick}
            onMouseEnter={() => setHoveredId(mod.id)}
            onMouseLeave={() => setHoveredId(null)}
            glowColor={mod.glow}
            maxTilt={11}
            className={`group p-5 rounded-2xl bg-slate-950/78 hover:bg-slate-900/90 border border-slate-800/90 ${mod.hoverBorder} transition-colors cursor-pointer backdrop-blur-xl shadow-2xl`}
          >
            <div className="flex items-center justify-between mb-3" style={{ transformStyle: 'preserve-3d' }}>
              {/* Floating 3D Icon Pod on Z-axis */}
              <div className="relative">
                <div
                  aria-hidden="true"
                  className="absolute inset-0 rounded-xl bg-black/50 blur-md transition-transform duration-300"
                  style={{
                    transform: isHovered ? 'translateY(8px) scale(0.9)' : 'translateY(2px) scale(0.95)',
                  }}
                />
                <div
                  className={`relative p-2.5 rounded-xl border shadow-lg transition-transform duration-300 ${mod.iconBox}`}
                  style={{
                    transform: isHovered ? 'translateZ(40px) scale(1.08)' : 'translateZ(14px)',
                  }}
                >
                  <IconComp className="w-5 h-5" />
                </div>
              </div>

              <span
                className={`text-[10px] font-mono font-semibold px-2.5 py-1 rounded-full bg-slate-900/90 border border-slate-800 transition-all duration-300 ${mod.tagColor}`}
                style={{
                  transform: isHovered ? 'translateZ(30px)' : 'translateZ(10px)',
                }}
              >
                MODUL {mod.id} &rarr;
              </span>
            </div>

            <div
              className="transition-transform duration-300"
              style={{
                transform: isHovered ? 'translateZ(22px)' : 'translateZ(6px)',
              }}
            >
              <h3 className="text-sm font-bold text-white tracking-tight">
                {mod.title}
              </h3>
              <p className="text-xs text-slate-300 mt-1.5 font-light leading-relaxed">
                {mod.desc}
              </p>
            </div>

            <div
              className="mt-4 pt-3 border-t border-slate-800/80 flex items-center justify-between text-[10px] font-mono text-slate-400 transition-transform duration-300"
              style={{
                transform: isHovered ? 'translateZ(16px)' : 'translateZ(4px)',
              }}
            >
              <span>{mod.pill}</span>
              <span className={`${mod.tagColor} opacity-80 group-hover:opacity-100`}>
                {mod.id === '03' ? 'Lihat Metodologi' : 'Buka Simulasi'} &rarr;
              </span>
            </div>
          </TiltCard3D>
        )
      })}
    </div>
  )
}
