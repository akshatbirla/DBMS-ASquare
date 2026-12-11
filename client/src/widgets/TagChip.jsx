export default function TagChip({ label, colour = '#FFB020', active = false, onClick, count }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold transition-all border whitespace-nowrap min-h-[38px] ${
        active
          ? 'bg-[#FFB020] text-[#0B0B14] border-[#FFB020]'
          : 'bg-[#171724] text-[#F5F2EA] border-[#2A2A40] hover:border-[#FFB020]/60'
      }`}
    >
      <span
        className="w-2 h-2 rounded-full shrink-0"
        style={{ backgroundColor: active ? '#0B0B14' : colour }}
      />
      <span>{label}</span>
      {count !== undefined && (
        <span className={`text-[11px] ${active ? 'text-[#0B0B14]/80' : 'text-[#9A9AB0]'}`}>
          {count}
        </span>
      )}
    </button>
  );
}
