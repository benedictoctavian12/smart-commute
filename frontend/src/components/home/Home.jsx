import SystemStatusBar from './SystemStatusBar'
import WelcomeHero from './WelcomeHero'
import ModuleGrid from './ModuleGrid'

function MinimalRouteBackdrop() {
  return (
    <div aria-hidden="true" className="absolute inset-0 overflow-hidden pointer-events-none">
      <svg
        viewBox="0 0 1440 540"
        preserveAspectRatio="none"
        className="absolute inset-0 w-full h-full opacity-[0.18]"
      >
        <path
          d="M -60 410 C 220 330, 480 430, 780 305 S 1180 215, 1500 260"
          fill="none"
          stroke="#10b981"
          strokeWidth="1.25"
          strokeDasharray="10 18"
          className="animate-route-stream"
        />
        <path
          d="M -60 220 C 310 155, 590 270, 910 190 S 1220 120, 1500 155"
          fill="none"
          stroke="#ffffff"
          strokeOpacity="0.28"
          strokeWidth="1"
          strokeDasharray="6 22"
          className="animate-route-stream-slow"
        />
        <path
          d="M -60 475 C 340 445, 720 495, 1080 415 S 1340 375, 1500 390"
          fill="none"
          stroke="#ffffff"
          strokeOpacity="0.14"
          strokeWidth="1"
        />
      </svg>
    </div>
  )
}

export default function Home({ onStart, onNavigateMethodology }) {
  return (
    <div className="relative w-full overflow-x-clip">
      <MinimalRouteBackdrop />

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
