import { ArrowUpRight, Clock, CloudSun, Compass } from 'lucide-react'

const FEATURES = [
  {
    id: 'compare',
    tag: '3 MODA',
    title: 'KRL • Motor • Mobil',
    desc: 'Durasi, CO₂, & risiko telat dalam satu koridor.',
    actionLabel: 'Buka peta',
    Icon: Compass,
  },
  {
    id: 'weather',
    tag: 'HOURLY WMO',
    title: 'Cuaca & PM2.5 per Jam',
    desc: 'Prakiraan hujan, suhu, & paparan udara sesuai jam berangkat.',
    actionLabel: 'Cek koridor',
    Icon: CloudSun,
  },
  {
    id: 'timing',
    tag: 'ML + HMM',
    title: 'Saran Jam Berangkat',
    desc: 'Deteksi jendela berangkat paling efisien di luar jam puncak.',
    actionLabel: 'Lihat grafik',
    Icon: Clock,
  },
]

export default function ModuleGrid({ onStart, onNavigateMethodology }) {
  return (
    <div className="rounded-xl bg-[#13161b] border border-white/10 overflow-hidden grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-white/10">
      {FEATURES.map((item) => {
        const IconComp = item.Icon
        const handleClick =
          item.id === 'timing' && onNavigateMethodology ? onNavigateMethodology : onStart

        return (
          <button
            key={item.id}
            type="button"
            onClick={handleClick}
            className="group text-left p-5 hover:bg-white/[0.025] transition-colors duration-200 cursor-pointer flex flex-col justify-between gap-4 focus:outline-none focus-visible:bg-white/[0.04]"
          >
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-mono text-[10px] tracking-wider text-emerald-400">
                  <IconComp className="w-3.5 h-3.5" />
                  <span>{item.tag}</span>
                </span>
                <ArrowUpRight className="w-4 h-4 text-zinc-600 group-hover:text-zinc-300 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </div>
              <h2 className="text-sm font-semibold text-zinc-100 tracking-tight">
                {item.title}
              </h2>
              <p className="text-xs text-zinc-400 leading-relaxed">
                {item.desc}
              </p>
            </div>
            <span className="text-[11px] font-medium text-zinc-500 group-hover:text-emerald-400 transition-colors">
              {item.actionLabel}
            </span>
          </button>
        )
      })}
    </div>
  )
}
