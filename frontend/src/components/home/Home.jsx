import HeroCityScene from '../three/HeroCityScene'
import SystemStatusBar from './SystemStatusBar'
import WelcomeHero from './WelcomeHero'
import ModuleGrid from './ModuleGrid'

export default function Home({ onStart, onNavigateMethodology }) {
  return (
    <div className="relative w-full overflow-x-clip">
      <HeroCityScene />

      <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 pt-6 pb-14 sm:pt-10 sm:pb-20 flex flex-col gap-10 sm:gap-14">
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
