export default function HmmSection() {
  return (
    <div className="p-4 sm:p-5 rounded-xl bg-[#13161b] border border-white/10 space-y-3">
      <div className="flex items-center gap-2.5">
        <span className="text-[11px] font-mono font-medium uppercase tracking-wider text-amber-400">
          Teori 02
        </span>
        <span className="text-zinc-600">&bull;</span>
        <h4 className="text-sm font-semibold text-zinc-100">
          Hidden Markov Model (HMM)
        </h4>
      </div>
      <p className="text-xs text-zinc-400 leading-relaxed">
        Digunakan ketika keadaan lingkungan sebenarnya (hidden states: cuaca dan kepadatan mikro) diinferensikan melalui observasi fisik (emission states: waktu tempuh dan status keterlambatan):
      </p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 font-mono text-xs">
        <div className="bg-[#0e1013] p-3 rounded-lg border border-white/10 text-zinc-400">
          <strong className="text-zinc-100 block mb-1">Transition Matrix (A)</strong>
          Peluang transisi kondisi lalu lintas dan cuaca antar periode.
        </div>
        <div className="bg-[#0e1013] p-3 rounded-lg border border-white/10 text-zinc-400">
          <strong className="text-zinc-100 block mb-1">Emission Matrix (B)</strong>
          P(Observasi | Hidden State) untuk kalibrasi risiko keterlambatan.
        </div>
      </div>
    </div>
  )
}
