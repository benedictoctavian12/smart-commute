export default function MarkovSection() {
  return (
    <div className="p-4 sm:p-5 rounded-xl bg-[#13161b] border border-white/10 space-y-3">
      <div className="flex items-center gap-2.5">
        <span className="text-[11px] font-mono font-medium uppercase tracking-wider text-emerald-400">
          Teori 01
        </span>
        <span className="text-zinc-600">&bull;</span>
        <h4 className="text-sm font-semibold text-zinc-100">
          Markov Chain &amp; Stationary Distribution
        </h4>
      </div>
      <p className="text-xs text-zinc-400 leading-relaxed">
        Sistem memodelkan transisi kondisi cuaca harian menggunakan rantai Markov berhingga (finite-state Markov chain). Distribusi stasioner diperoleh melalui persamaan kesetimbangan:
      </p>
      <div className="bg-[#0e1013] p-3.5 rounded-lg border border-white/10 font-mono text-xs text-zinc-200 overflow-x-auto">
        &pi; A = &pi; &nbsp;&nbsp;&rArr;&nbsp;&nbsp; &pi; = [0.218 (Rainy), 0.273 (Cloudy), 0.509 (Sunny)]
      </div>
    </div>
  )
}
