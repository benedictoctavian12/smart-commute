export default function JointLikelihoodCard() {
  return (
    <div className="p-4 sm:p-5 rounded-xl bg-[#13161b] border border-white/10 space-y-3">
      <div className="flex items-center gap-2.5">
        <span className="text-[11px] font-mono font-medium uppercase tracking-wider text-emerald-400">
          Kalkulasi
        </span>
        <span className="text-zinc-600">&bull;</span>
        <h4 className="text-sm font-semibold text-zinc-100">
          Evaluasi Probabilitas Skenario (Joint Likelihood)
        </h4>
      </div>
      <p className="text-xs text-zinc-400 leading-relaxed">
        Peluang bersama urutan observasi fisik dan urutan status tersembunyi dihitung dengan formulasi rantai:
      </p>
      <div className="bg-[#0e1013] p-3.5 rounded-lg border border-white/10 font-mono text-xs text-emerald-300 overflow-x-auto">
        P(Y; X) = &pi;(X₁) &times; P(Y₁ | X₁) &times; P(X₂ | X₁) &times; P(Y₂ | X₂) &times; P(X₃ | X₂) &times; P(Y₃ | X₃)
      </div>
    </div>
  )
}
