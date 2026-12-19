import HeroCityScene from '../three/HeroCityScene'
import ScrollReveal from '../three/ScrollReveal'
import SystemStatusBar from './SystemStatusBar'
import WelcomeHero from './WelcomeHero'

export default function Home({ onStart, onNavigateEvaluasi }) {
  return (
    <div className="relative w-full flex-1 flex items-center overflow-x-clip">
      <HeroCityScene />

      <div className="relative z-10 w-full max-w-6xl mx-auto px-4 sm:px-6 flex flex-col gap-6 sm:gap-8">
        <ScrollReveal>
          <SystemStatusBar />
        </ScrollReveal>

        <ScrollReveal delay={80}>
          <WelcomeHero
            onStart={onStart}
            onNavigateEvaluasi={onNavigateEvaluasi}
          />
        </ScrollReveal>
      </div>
    </div>
  )
}
