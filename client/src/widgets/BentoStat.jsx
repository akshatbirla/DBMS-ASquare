export default function BentoStat({ label, value, hint, accent = false, icon: Icon, className = '', children }) {
  return (
    <div
      className={`rounded-[20px] p-6 border transition-colors ${
        accent
          ? 'bg-[#1F1F30] border-[#FFB020]/40'
          : 'bg-[#171724] border-[#2A2A40]'
      } ${className}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-wider text-[#9A9AB0] font-semibold">
            {label}
          </p>
          <p className="font-display text-3xl sm:text-4xl font-bold text-[#F5F2EA] mt-2">
            {value}
          </p>
          {hint && <p className="text-xs text-[#9A9AB0] mt-2">{hint}</p>}
        </div>
        {Icon && (
          <div className="w-11 h-11 rounded-2xl bg-[#0B0B14] border border-[#2A2A40] flex items-center justify-center text-[#FFB020] shrink-0">
            <Icon className="w-5 h-5" />
          </div>
        )}
      </div>
      {children && <div className="mt-4">{children}</div>}
    </div>
  );
}
