import { Mic2 } from 'lucide-react';

export default function LineupList({ lineup }) {
  if (!lineup) return null;
  const artists = String(lineup)
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  if (artists.length === 0) return null;

  return (
    <div className="bg-[#15151D] border border-white/10 rounded-[20px] p-6 space-y-3">
      <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#FFB020]">
        <Mic2 className="w-4 h-4" />
        <span>Lineup &amp; Speakers</span>
      </div>
      <div className="flex flex-wrap gap-2">
        {artists.map((name) => (
          <span
            key={name}
            className="px-4 py-2 rounded-full bg-[#0B0B0F] border border-white/10 text-xs font-semibold text-[#F5F2EA]"
          >
            {name}
          </span>
        ))}
      </div>
    </div>
  );
}
