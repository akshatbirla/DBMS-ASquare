export default function FestoraLogo({ size = 'md', showTagline = false }) {
  const dims = size === 'sm' ? 'w-8 h-8' : size === 'lg' ? 'w-11 h-11' : 'w-9 h-9';
  return (
    <div className="flex items-center gap-2.5 group">
      <img
        src="/logo.jpg"
        alt="Festora"
        className={`${dims} rounded-xl object-cover ring-1 ring-white/15 shadow-sm group-hover:ring-[#FFB020] transition-all`}
      />
      <div className="flex flex-col leading-none">
        <span className="font-display text-lg font-extrabold tracking-tight text-[#F5F2EA] group-hover:text-[#FFB020] transition-colors uppercase">
          Festora
        </span>
        {showTagline && (
          <span className="text-[10px] font-semibold text-[#FFB020] tracking-widest uppercase">
            Campus Live
          </span>
        )}
      </div>
    </div>
  );
}
