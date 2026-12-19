import { ArrowDown } from 'lucide-react'
import HeroCityScene from '../three/HeroCityScene'
import ScrollReveal from '../three/ScrollReveal'
import SystemStatusBar from './SystemStatusBar'
import WelcomeHero from './WelcomeHero'

export default function Home({ onStart, onNavigateEvaluasi }) {
  return (
    <div className="relative w-full flex-1 flex flex-col justify-between overflow-x-clip">
      <HeroCityScene />

      {/* Main Centered Hero Content */}
      <div className="relative z-10 w-full max-w-6xl mx-auto px-4 sm:px-6 flex-1 flex flex-col justify-center gap-6 sm:gap-8">
        <ScrollReveal variant="hero" delay={0}>
          <SystemStatusBar />
        </ScrollReveal>

        <WelcomeHero
          onStart={onStart}
          onNavigateEvaluasi={onNavigateEvaluasi}
        />
      </div>

      {/* Minimalist Scroll Guidance Cue at Bottom of #beranda */}
      <div className="relative z-10 w-full max-w-6xl mx-auto px-4 sm:px-6 pt-8 pb-2 flex justify-center sm:justify-start">
        <button
          type="button"
          onClick={onStart}
          aria-label="Gulir ke bagian Simulasi"
          className="group inline-flex items-center gap-2.5 py-2 px-3 rounded-full text-xs font-medium text-zinc-400 hover:text-zinc-100 transition-colors cursor-pointer focus:outline-none"
        >
          <span className="font-mono text-[11px] uppercase tracking-[0.16em]">
            Scroll untuk lanjut
          </span>
          <span className="inline-flex items-center justify-center w-6 h-6 rounded-full border border-white/12 bg-white/[0.03] group-hover:border-emerald-400/45 group-hover:text-emerald-300 transition-colors">
            <ArrowDown className="w-3.5 h-3.5 animate-scroll-cue" />
          </span>
        </button>
      </div>
    </div>
  )
}
