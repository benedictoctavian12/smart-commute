import { ArrowDown } from 'lucide-react'
import ScrollReveal from '../three/ScrollReveal'

export default function WelcomeHero({ onStart, onNavigateEvaluasi }) {
  return (
    <div className="relative max-w-4xl py-2 sm:py-4">
      {/* Editorial Chapter Watermark 01 */}
      <span
        aria-hidden="true"
        className="pointer-events-none select-none font-mono font-bold text-[5.5rem] sm:text-[7.5rem] lg:text-[9rem] leading-none tracking-tighter text-zinc-100 opacity-[0.045] absolute -top-8 right-0"
      >
        01
      </span>

      <ScrollReveal variant="hero" delay={60}>
        <div className="inline-flex items-center gap-2.5">
          <span className="w-7 h-px bg-emerald-400/55" aria-hidden="true" />
          <p className="font-mono text-[11px] font-medium uppercase tracking-[0.2em] text-emerald-400">
            01 &bull; SmartCommute
          </p>
        </div>

        <h1 className="mt-4 text-4xl md:text-5xl lg:text-6xl font-semibold tracking-tight text-zinc-50 leading-[1.08]">
          Pilih moda &amp; jam berangkat{' '}
          <span className="text-zinc-400">tanpa terjebak macet.</span>
        </h1>
      </ScrollReveal>

      <ScrollReveal variant="hero" delay={140}>
        <p className="mt-5 text-sm sm:text-base text-zinc-400 max-w-xl leading-relaxed">
          Bandingkan KRL, Motor, dan Mobil secara instan berdasarkan durasi, cuaca, dan risiko telat.
        </p>
      </ScrollReveal>

      <ScrollReveal variant="hero" delay={210}>
        <div className="mt-8 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onStart}
            className="group inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-[#0e1013] font-semibold text-sm transition-colors cursor-pointer"
          >
            <span>Mulai Simulasi</span>
            <ArrowDown className="w-4 h-4 transition-transform duration-200 group-hover:translate-y-0.5" />
          </button>

          {onNavigateEvaluasi && (
            <button
              type="button"
              onClick={onNavigateEvaluasi}
              className="inline-flex items-center px-4 py-2.5 rounded-lg bg-[#13161b]/90 hover:bg-[#191d24] text-zinc-300 hover:text-zinc-100 text-sm font-medium border border-white/10 transition-colors cursor-pointer"
            >
              Cara Kerja Model
            </button>
          )}
        </div>
      </ScrollReveal>
    </div>
  )
}
