import { Calendar, Clock } from 'lucide-react'

export default function ScheduleControls({
  departureTime,
  setDepartureTime,
  targetArrivalTime,
  setTargetArrivalTime,
  dayType,
  setDayType,
}) {
  return (
    <div className="rounded-2xl bg-slate-950/90 border border-slate-800/90 p-3 space-y-2.5">
      <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
        <Clock className="w-3.5 h-3.5 text-emerald-400" /> Rencana Jadwal &amp; Waktu
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div className="space-y-1">
          <label className="text-[10px] font-mono text-slate-400">Jam Berangkat</label>
          <input
            type="time"
            value={departureTime}
            onChange={(e) => setDepartureTime(e.target.value)}
            className="w-full bg-slate-900 border border-slate-800 hover:border-slate-700 rounded-xl px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-sky-500 transition"
          />
        </div>

        <div className="space-y-1">
          <label className="text-[10px] font-mono text-slate-400">Target Tiba</label>
          <input
            type="time"
            value={targetArrivalTime}
            onChange={(e) => setTargetArrivalTime(e.target.value)}
            className="w-full bg-slate-900 border border-slate-800 hover:border-slate-700 rounded-xl px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-sky-500 transition"
          />
        </div>
      </div>

      <div className="space-y-1">
        <label className="text-[10px] font-mono text-slate-400 flex items-center gap-1">
          <Calendar className="w-3 h-3 text-indigo-400" /> Tipe Hari
        </label>
        <select
          value={dayType}
          onChange={(e) => setDayType(e.target.value)}
          className="w-full bg-slate-900 border border-slate-800 hover:border-slate-700 rounded-xl px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-sky-500 transition cursor-pointer"
        >
          <option value="weekday">Hari Kerja (Senin - Jumat)</option>
          <option value="weekend">Akhir Pekan (Sabtu - Minggu)</option>
          <option value="holiday">Hari Libur Nasional</option>
        </select>
      </div>
    </div>
  )
}
