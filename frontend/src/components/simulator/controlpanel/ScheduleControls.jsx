export default function ScheduleControls({
  departureTime,
  setDepartureTime,
  targetArrivalTime,
  setTargetArrivalTime,
  dayType,
  setDayType,
}) {
  return (
    <div className="grid grid-cols-3 divide-x divide-white/[0.08] h-full">
      <div className="px-3.5 py-3 flex flex-col justify-center">
        <label
          htmlFor="departure-time-input"
          className="text-[10px] font-medium uppercase tracking-wider text-zinc-400"
        >
          Berangkat
        </label>
        <input
          id="departure-time-input"
          type="time"
          value={departureTime ?? '07:30'}
          onChange={(e) => setDepartureTime(e.target.value)}
          className="mt-1 w-full bg-transparent text-xs sm:text-sm font-medium text-zinc-100 tabular-nums focus:outline-none cursor-pointer"
        />
      </div>

      <div className="px-3.5 py-3 flex flex-col justify-center">
        <label
          htmlFor="arrival-time-input"
          className="text-[10px] font-medium uppercase tracking-wider text-zinc-400"
        >
          Target Tiba
        </label>
        <input
          id="arrival-time-input"
          type="time"
          value={targetArrivalTime ?? '09:00'}
          onChange={(e) => setTargetArrivalTime(e.target.value)}
          className="mt-1 w-full bg-transparent text-xs sm:text-sm font-medium text-zinc-100 tabular-nums focus:outline-none cursor-pointer"
        />
      </div>

      <div className="px-3.5 py-3 flex flex-col justify-center">
        <label
          htmlFor="day-type-select"
          className="text-[10px] font-medium uppercase tracking-wider text-zinc-400"
        >
          Hari
        </label>
        <select
          id="day-type-select"
          value={dayType}
          onChange={(e) => setDayType(e.target.value)}
          className="mt-1 w-full bg-transparent text-xs sm:text-sm font-medium text-zinc-100 focus:outline-none cursor-pointer [&>option]:bg-[#13161b] [&>option]:text-zinc-100"
        >
          <option value="weekday">Hari Kerja</option>
          <option value="weekend">Akhir Pekan</option>
          <option value="holiday">Hari Libur</option>
        </select>
      </div>
    </div>
  )
}
