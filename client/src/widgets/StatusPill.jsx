const STATUS_MAP = {
  // Show statuses
  idea: { label: 'Idea', cls: 'bg-[#2A2A40] text-[#9A97A3] border-white/10' },
  live: { label: 'Live', cls: 'bg-[#2DD4BF]/15 text-[#2DD4BF] border-[#2DD4BF]/40' },
  booking_open: { label: 'Booking Open', cls: 'bg-[#FFB020]/15 text-[#FFB020] border-[#FFB020]/40' },
  booking_closed: { label: 'Booking Closed', cls: 'bg-orange-500/15 text-orange-400 border-orange-500/40' },
  happening: { label: 'Happening', cls: 'bg-[#FF5A5F]/15 text-[#FF5A5F] border-[#FF5A5F]/40' },
  wrapped: { label: 'Wrapped', cls: 'bg-white/10 text-[#9A97A3] border-white/15' },
  called_off: { label: 'Called Off', cls: 'bg-red-500/15 text-red-400 border-red-500/40' },
  // Booking / Pay states
  booked: { label: 'Booked', cls: 'bg-[#2DD4BF]/15 text-[#2DD4BF] border-[#2DD4BF]/40' },
  waitlisted: { label: 'Waitlisted', cls: 'bg-[#FFB020]/15 text-[#FFB020] border-[#FFB020]/40' },
  cancelled: { label: 'Cancelled', cls: 'bg-white/10 text-[#9A97A3] border-white/10' },
  checked_in: { label: 'Checked In', cls: 'bg-emerald-400/15 text-emerald-300 border-emerald-400/40' },
  no_show: { label: 'No Show', cls: 'bg-red-500/15 text-red-400 border-red-500/40' },
  free: { label: 'Free', cls: 'bg-[#2DD4BF]/15 text-[#2DD4BF] border-[#2DD4BF]/40' },
  pending: { label: 'Pending', cls: 'bg-[#FFB020]/15 text-[#FFB020] border-[#FFB020]/40' },
  paid: { label: 'Paid', cls: 'bg-emerald-400/15 text-emerald-300 border-emerald-400/40' },
  refunded: { label: 'Refunded', cls: 'bg-white/10 text-[#9A97A3] border-white/10' },
  partially_refunded: { label: 'Partial Refund', cls: 'bg-orange-500/15 text-orange-400 border-orange-500/40' },
};

export default function StatusPill({ status }) {
  const item = STATUS_MAP[status] || {
    label: status || 'Unknown',
    cls: 'bg-[#2A2A40] text-[#9A97A3] border-white/10',
  };
  return (
    <span
      className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold border whitespace-nowrap ${item.cls}`}
    >
      {item.label}
    </span>
  );
}
