export default function SeatMeter({ freeSeats = 0, seatLimit = 1, compact = false }) {
  const limit = Math.max(Number(seatLimit) || 1, 1);
  const free = Math.max(Number(freeSeats) || 0, 0);
  const taken = Math.max(limit - free, 0);
  const pct = Math.min(Math.round((taken / limit) * 100), 100);

  return (
    <div className="w-full">
      <div className="flex items-center justify-between text-xs mb-1.5">
        <span className="text-[#9A9AB0]">
          {free === 0 ? 'Sold out' : `${free} seats left`}
        </span>
        {!compact && (
          <span className="text-[#F5F2EA] font-medium">
            {taken}/{limit} ({pct}%)
          </span>
        )}
      </div>
      <div className="w-full h-1.5 bg-[#2A2A40] rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-300 ${
            pct >= 90 ? 'bg-[#FF6B4A]' : 'bg-[#FFB020]'
          }`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
