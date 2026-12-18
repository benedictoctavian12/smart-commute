import { ArrowRight } from 'lucide-react'

export default function WelcomeHero({ onStart, onNavigateMethodology }) {
  return (
    <div className="max-w-3xl py-4 sm:py-8">
      <p className="text-xs font-medium uppercase tracking-[0.16em] text-emerald-400">
        Perencana Komuter Harian
      </p>

      <h1 className="mt-4 text-3xl sm:text-5xl lg:text-[3.35rem] font-semibold tracking-[-0.025em] text-zinc-50 leading-[1.12]">
        Pilih moda dan jam berangkat{' '}
        <span className="text-zinc-400">sebelum macet menahan perjalanan Anda.</span>
      </h1>

      <p className="mt-5 text-sm sm:text-base text-zinc-400 max-w-2xl leading-relaxed">
        Bandingkan waktu tempuh, risiko terlambat, kondisi cuaca, dan dampak polusi antara KRL,
        sepeda motor, dan mobil pribadi secara langsung di satu halaman.
      </p>

      <div className="mt-8 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={onStart}
          className="group inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-[#0e1013] font-semibold text-sm transition-colors cursor-pointer"
        >
          <span>Mulai Simulasi Rute</span>
          <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5" />
        </button>

        {onNavigateMethodology && (
          <button
            type="button"
            onClick={onNavigateMethodology}
            className="inline-flex items-center px-4 py-2.5 rounded-lg bg-[#13161b] hover:bg-[#191d24] text-zinc-200 text-sm font-medium border border-white/10 transition-colors cursor-pointer"
          >
            Cara Kerja Sistem
          </button>
        )}
      </div>
    </div>
  )
}
