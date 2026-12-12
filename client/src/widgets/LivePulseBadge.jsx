export default function LivePulseBadge({ label = 'LIVE NOW', tone = 'amber' }) {
  const cls =
    tone === 'coral'
      ? 'bg-[#FF5A5F]/15 text-[#FF5A5F] border-[#FF5A5F]/30'
      : tone === 'mint'
      ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
      : 'bg-[#FFB020]/15 text-[#FFB020] border-[#FFB020]/30';
  const dot =
    tone === 'coral' ? 'bg-[#FF5A5F]' : tone === 'mint' ? 'bg-emerald-400' : 'bg-[#FFB020]';

  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider border ${cls}`}>
      <span className="relative flex h-2 w-2">
        <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${dot}`} />
        <span className={`relative inline-flex rounded-full h-2 w-2 ${dot}`} />
      </span>
      {label}
    </span>
  );
}
