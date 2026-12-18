import ScrollReveal from '../../three/ScrollReveal'
import TiltCard3D from '../../three/TiltCard3D'

export default function JointLikelihoodCard() {
  return (
    <ScrollReveal delay={80}>
      <TiltCard3D
        maxTilt={4}
        scaleOnHover={1.005}
        glowColor="rgba(52, 211, 153, 0.18)"
        className="p-6 rounded-2xl bg-slate-900/70 backdrop-blur-xl border border-slate-800/90 space-y-4 shadow-xl"
      >
        <div className="flex items-center gap-2" style={{ transform: 'translateZ(14px)' }}>
          <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 font-mono text-xs font-bold border border-emerald-500/20">
            KALKULASI
          </span>
          <h3 className="text-lg font-bold text-white">
            Evaluasi Probabilitas Skenario (Joint Likelihood)
          </h3>
        </div>
        <p className="text-sm text-slate-300 leading-relaxed" style={{ transform: 'translateZ(10px)' }}>
          Peluang bersama urutan observasi fisik dan urutan status tersembunyi dihitung dengan formulasi rantai:
        </p>
        <div
          className="bg-slate-950/90 p-4 rounded-xl border border-slate-800 font-mono text-xs text-emerald-300 overflow-x-auto"
          style={{ transform: 'translateZ(18px)' }}
        >
          P(Y; X) = &pi;(X₁) &times; P(Y₁ | X₁) &times; P(X₂ | X₁) &times; P(Y₂ | X₂) &times; P(X₃ | X₂) &times; P(Y₃ | X₃)
        </div>
      </TiltCard3D>
    </ScrollReveal>
  )
}
