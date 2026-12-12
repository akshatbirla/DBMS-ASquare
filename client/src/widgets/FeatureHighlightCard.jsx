export default function FeatureHighlightCard({ icon: Icon, title, description, accent = 'amber' }) {
  const iconCls =
    accent === 'coral'
      ? 'bg-[#FF5A5F]/15 text-[#FF5A5F]'
      : accent === 'mint'
      ? 'bg-emerald-500/15 text-emerald-400'
      : 'bg-[#FFB020]/15 text-[#FFB020]';

  return (
    <div className="rounded-3xl bg-[#15151D] border border-white/10 p-5 space-y-3 hover:border-[#FFB020]/40 transition-colors">
      {Icon && (
        <div className={`w-10 h-10 rounded-2xl flex items-center justify-center ${iconCls}`}>
          <Icon className="w-5 h-5" />
        </div>
      )}
      <h3 className="font-display text-base font-bold text-[#F5F2EA]">{title}</h3>
      <p className="text-xs text-[#9A97A3] leading-relaxed">{description}</p>
    </div>
  );
}
