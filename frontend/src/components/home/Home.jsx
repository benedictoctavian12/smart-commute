import HeroCityScene from '../three/HeroCityScene'
import SystemStatusBar from './SystemStatusBar'
import WelcomeHero from './WelcomeHero'
import ModuleGrid from './ModuleGrid'

export default function Home({ onStart, onNavigateMethodology }) {
  return (
    <div className="relative w-full flex-1 overflow-x-clip">
      <HeroCityScene />

      <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 pt-6 pb-10 sm:pt-8 sm:pb-12 flex flex-col gap-7 sm:gap-9">
        {/* Top unified live status strip */}
        <SystemStatusBar />

        {/* Editorial Hero */}
        <WelcomeHero
          onStart={onStart}
          onNavigateMethodology={onNavigateMethodology}
        />

        {/* Single unified 3-column horizontal feature strip */}
        <ModuleGrid
          onStart={onStart}
          onNavigateMethodology={onNavigateMethodology}
        />
      </div>
    </div>
  )
}
