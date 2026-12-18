import ScrollReveal from '../three/ScrollReveal'
import TiltCard3D from '../three/TiltCard3D'

export default function MarkovSection() {
  return (
    <ScrollReveal>
      <TiltCard3D
        maxTilt={4}
        scaleOnHover={1.005}
        glowColor="rgba(56, 189, 248, 0.18)"
        className="p-6 rounded-2xl bg-slate-900/70 backdrop-blur-xl border border-slate-800/90 space-y-4 shadow-xl"
      >
        <div className="flex items-center gap-2" style={{ transform: 'translateZ(14px)' }}>
          <span className="px-2 py-0.5 rounded bg-sky-500/10 text-sky-400 font-mono text-xs font-bold border border-sky-500/20">
            TEORI 1
          </span>
          <h3 className="text-lg font-bold text-white">Markov Chain &amp; Stationary Distribution</h3>
        </div>
        <p className="text-sm text-slate-300 leading-relaxed" style={{ transform: 'translateZ(10px)' }}>
          Sistem memodelkan transisi kondisi cuaca harian menggunakan rantai Markov berhingga (*finite-state Markov chain*). Distribusi stasioner diperoleh melalui persamaan kesetimbangan:
        </p>
        <div
          className="bg-slate-950/90 p-4 rounded-xl border border-slate-800 font-mono text-xs text-sky-300 overflow-x-auto"
          style={{ transform: 'translateZ(18px)' }}
        >
          &pi; A = &pi; &nbsp;&nbsp;&rArr;&nbsp;&nbsp; &pi; = [0.218 (Rainy), 0.273 (Cloudy), 0.509 (Sunny)]
        </div>
      </TiltCard3D>
    </ScrollReveal>
  )
}
