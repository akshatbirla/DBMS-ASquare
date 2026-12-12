import { Clock } from 'lucide-react';

export default function CountdownPill({ targetDate }) {
  if (!targetDate) return null;
  const diffMs = new Date(targetDate).getTime() - Date.now();
  if (diffMs <= 0) {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/5 border border-white/10 text-[11px] font-semibold text-[#9A97A3]">
        <Clock className="w-3 h-3" /> Closed
      </span>
    );
  }
  const days = Math.floor(diffMs / 86400000);
  const hours = Math.floor((diffMs % 86400000) / 3600000);
  const label = days > 0 ? `${days}d ${hours}h left` : `${hours}h left`;

  return (
    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#FFB020]/15 border border-[#FFB020]/30 text-[11px] font-bold text-[#FFB020]">
      <Clock className="w-3 h-3" /> {label}
    </span>
  );
}
