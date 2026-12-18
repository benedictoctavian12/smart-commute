import { useState, useEffect } from 'react'
import { ChevronDown, Sparkles } from 'lucide-react'

export default function WelcomeHero({ onStart }) {
  const [stage, setStage] = useState(0)

  useEffect(() => {
    const t1 = setTimeout(() => setStage(1), 150)
    const t2 = setTimeout(() => setStage(2), 650)
    const t3 = setTimeout(() => setStage(3), 1000)

    return () => {
      clearTimeout(t1)
      clearTimeout(t2)
      clearTimeout(t3)
    }
  }, [])

  return (
    <div className="my-auto py-8 sm:py-10 flex flex-col items-center text-center">
      {/* 1. macOS Hello + Spatial Pill */}
      <div
        className={`transition-all duration-1000 transform flex flex-col items-center gap-3 ${
          stage >= 1
            ? 'opacity-100 translate-y-0 filter blur-0'
            : 'opacity-0 translate-y-6 filter blur-sm'
        }`}
      >
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-950/80 border border-sky-500/30 text-[11px] font-mono text-sky-300 backdrop-blur-md shadow-lg shadow-sky-500/10">
          <Sparkles className="w-3 h-3 text-sky-400" />
          <span>SPATIAL TRANSIT &amp; HYBRID AI ENGINE</span>
        </div>

        <span className="font-serif italic text-5xl sm:text-7xl text-transparent bg-clip-text bg-gradient-to-r from-sky-200 via-white to-slate-300 tracking-tight drop-shadow-[0_0_35px_rgba(56,189,248,0.32)] select-none">
          Hello.
        </span>
      </div>

      {/* 2. Sub-Header & Content with subtle glass halo for readability over 3D scene */}
      <div
        className={`mt-4 px-5 py-5 sm:px-8 sm:py-6 rounded-3xl bg-slate-950/55 backdrop-blur-md border border-slate-800/70 shadow-2xl transition-all duration-1000 delay-100 transform ${
          stage >= 2
            ? 'opacity-100 translate-y-0 filter blur-0'
            : 'opacity-0 translate-y-6 filter blur-sm'
        }`}
      >
        <h1 className="text-3xl sm:text-5xl font-extralight tracking-tight text-white max-w-2xl leading-tight">
          Mobilitas cerdas, <br />
          <span className="font-semibold text-transparent bg-clip-text bg-gradient-to-r from-sky-300 via-indigo-300 to-emerald-300">
            tanpa tebak-tebakan rute.
          </span>
        </h1>

        <p className="mt-4 text-sm sm:text-base text-slate-300 max-w-xl mx-auto font-light leading-relaxed">
          Platform penunjang keputusan perjalanan harian. Menyatukan koridor jalan raya, jaringan transit rel global, probabilitas cuaca, hingga optimasi emisi karbon dalam satu kanvas navigasi 3D terintegrasi.
        </p>
      </div>

      {/* 3. Action Buttons */}
      <div
        className={`mt-7 flex flex-wrap items-center justify-center gap-3.5 transition-all duration-700 transform ${
          stage >= 3
            ? 'opacity-100 translate-y-0'
            : 'opacity-0 translate-y-4 pointer-events-none'
        }`}
      >
        <button
          type="button"
          onClick={onStart}
          className="group px-6 py-3 rounded-2xl bg-gradient-to-r from-sky-400 to-emerald-400 text-slate-950 font-bold text-xs sm:text-sm shadow-xl shadow-sky-500/25 hover:brightness-110 hover:-translate-y-0.5 active:scale-95 transition-all flex items-center gap-2 cursor-pointer"
        >
          <span>Mulai Navigasi 3D</span>
          <span className="text-xs group-hover:translate-x-1 transition-transform">&rarr;</span>
        </button>

        <a
          href="https://github.com/benedictoctavian12/smart-commute"
          target="_blank"
          rel="noreferrer"
          className="px-5 py-3 rounded-2xl bg-slate-950/80 hover:bg-slate-900 text-slate-200 text-xs sm:text-sm font-medium border border-slate-700/80 hover:border-sky-500/40 transition-all backdrop-blur-md"
        >
          GitHub Repository
        </a>
      </div>

      {/* 4. Animated Scroll Cue */}
      <button
        type="button"
        onClick={onStart}
        className={`mt-8 group flex flex-col items-center gap-1.5 text-[11px] font-mono text-slate-400 hover:text-sky-300 transition-all duration-700 cursor-pointer ${
          stage >= 3 ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2 pointer-events-none'
        }`}
      >
        <span className="w-5 h-8 rounded-full border border-slate-700/90 bg-slate-950/70 flex items-start justify-center p-1 group-hover:border-sky-400/60 transition-colors">
          <span className="w-1 h-2 rounded-full bg-sky-400 animate-bounce" />
        </span>
        <span className="inline-flex items-center gap-1 tracking-wider uppercase text-[10px]">
          Scroll ke Simulasi
          <ChevronDown className="w-3 h-3 group-hover:translate-y-0.5 transition-transform" />
        </span>
      </button>
    </div>
  )
}
