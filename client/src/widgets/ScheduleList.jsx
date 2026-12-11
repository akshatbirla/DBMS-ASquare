import { Calendar, Clock } from 'lucide-react';
import { formatGateTime, formatShowDay } from '../utils/formatDay';

export default function ScheduleList({ dates = [], scheduleNote }) {
  return (
    <div className="bg-[#15151D] border border-white/10 rounded-[20px] p-6 space-y-4">
      <h2 className="font-display text-lg font-bold uppercase text-[#F5F2EA]">
        Dates &amp; Schedule
      </h2>

      {dates.length > 0 && (
        <div className="space-y-2.5">
          {dates.map((d, idx) => (
            <div
              key={d.id || idx}
              className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-2xl bg-[#0B0B0F] border border-white/10 text-xs"
            >
              <span className="inline-flex items-center gap-2 font-semibold text-[#F5F2EA]">
                <Calendar className="w-4 h-4 text-[#FFB020]" />
                {formatShowDay(d.show_day)}
              </span>
              <span className="inline-flex items-center gap-1.5 text-[#9A97A3]">
                <Clock className="w-3.5 h-3.5 text-[#2DD4BF]" />
                {formatGateTime(d.gates_open)} – {formatGateTime(d.gates_close)}
              </span>
            </div>
          ))}
        </div>
      )}

      {scheduleNote && (
        <p className="text-sm text-[#9A97A3] leading-relaxed border-t border-white/10 pt-3">
          {scheduleNote}
        </p>
      )}
    </div>
  );
}
