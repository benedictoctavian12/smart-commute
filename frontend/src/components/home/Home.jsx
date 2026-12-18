import HeroCityScene from '../three/HeroCityScene'
import SystemStatusBar from './SystemStatusBar'
import WelcomeHero from './WelcomeHero'
import ModuleGrid from './ModuleGrid'

export default function Home({ onStart, onNavigateMethodology }) {
  return (
    <div className="relative w-full overflow-x-clip">
      <HeroCityScene />

      <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 pt-5 pb-8 sm:pt-7 sm:pb-10 flex flex-col gap-7 sm:gap-9">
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
