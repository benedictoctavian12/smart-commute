import { ArrowDown } from 'lucide-react'

export default function WelcomeHero({ onStart, onNavigateEvaluasi }) {
  return (
    <div className="max-w-3xl py-2 sm:py-4">
      <p className="font-mono text-[11px] font-medium uppercase tracking-[0.18em] text-emerald-400">
        01 &bull; SmartCommute
      </p>

      <h1 className="mt-4 text-3xl sm:text-5xl lg:text-[3.4rem] font-bold tracking-[-0.03em] text-zinc-50 leading-[1.08]">
        Pilih moda &amp; jam berangkat{' '}
        <span className="text-zinc-400 font-semibold">tanpa terjebak macet.</span>
      </h1>

      <p className="mt-4 text-sm sm:text-base text-zinc-400 max-w-xl leading-relaxed">
        Bandingkan KRL, Motor, dan Mobil secara cepat berdasarkan durasi, cuaca, dan risiko telat.
      </p>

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
            className="inline-flex items-center px-4 py-2.5 rounded-lg bg-[#13161b] hover:bg-[#191d24] text-zinc-300 hover:text-zinc-100 text-sm font-medium border border-white/10 transition-colors cursor-pointer"
          >
            Cara Kerja Model
          </button>
        )}
      </div>
    </div>
  )
}
