import { ArrowRight } from 'lucide-react'

export default function WelcomeHero({ onStart, onNavigateMethodology }) {
  return (
    <div className="max-w-3xl py-4 sm:py-8">
      <p className="font-mono text-[11px] font-medium uppercase tracking-[0.18em] text-emerald-400">
        SmartCommute • Multimoda DSS
      </p>

      <h1 className="mt-3.5 text-3xl sm:text-5xl lg:text-[3.35rem] font-bold tracking-[-0.03em] text-zinc-50 leading-[1.1]">
        Pilih moda &amp; jam berangkat{' '}
        <span className="text-zinc-400 font-semibold">sebelum macet menahan rute Anda.</span>
      </h1>

      <p className="mt-4 text-sm sm:text-[15px] text-zinc-400 max-w-xl leading-relaxed">
        Perbandingan cepat <span className="text-zinc-200 font-medium">KRL</span>,{' '}
        <span className="text-zinc-200 font-medium">Motor</span>, &amp;{' '}
        <span className="text-zinc-200 font-medium">Mobil</span> berdasarkan waktu tempuh, risiko telat, cuaca, &amp; PM2.5.
      </p>

      <div className="mt-7 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={onStart}
          className="group inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-[#0e1013] font-semibold text-sm transition-colors cursor-pointer"
        >
          <span>Mulai Simulasi</span>
          <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5" />
        </button>

        {onNavigateMethodology && (
          <button
            type="button"
            onClick={onNavigateMethodology}
            className="inline-flex items-center px-4 py-2.5 rounded-lg bg-[#13161b] hover:bg-[#191d24] text-zinc-200 text-sm font-medium border border-white/10 transition-colors cursor-pointer"
          >
            Evaluasi Model
          </button>
        )}
      </div>
    </div>
  )
}
