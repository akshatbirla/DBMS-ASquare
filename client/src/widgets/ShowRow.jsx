import { Calendar, MapPin, Users } from 'lucide-react';
import { formatRupees, formatShowDay } from '../utils/formatDay';
import StatusPill from './StatusPill';

const FALLBACK_THUMB =
  'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=400&q=80';

export default function ShowRow({ show, onOpen, actions }) {
  return (
    <div className="bg-[#171724] border border-[#2A2A40] hover:border-[#3A3A58] rounded-[20px] p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 transition-colors">
      <div className="flex items-start sm:items-center gap-4 min-w-0">
        <img
          src={show.poster_url || FALLBACK_THUMB}
          alt={show.headline}
          className="w-16 h-20 rounded-2xl object-cover bg-[#1F1F30] shrink-0 border border-[#2A2A40]"
        />
        <div className="min-w-0 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <StatusPill status={show.show_status} />
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-[#1F1F30] text-[#9A9AB0] border border-[#2A2A40]">
              {show.tag_name}
            </span>
            <span className="text-xs font-semibold text-[#FFB020]">
              {formatRupees(show.ticket_price)}
            </span>
          </div>
          <button
            type="button"
            onClick={onOpen}
            className="text-left font-display text-base sm:text-lg font-bold text-[#F5F2EA] hover:text-[#FFB020] transition-colors truncate block max-w-full"
          >
            {show.headline}
          </button>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#9A9AB0]">
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-[#FFB020]" />
              {formatShowDay(show.show_day)}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-[#FFB020]" />
              {show.place}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-[#FFB020]" />
              {show.live_bookings ?? 0}/{show.seat_limit} booked
            </span>
          </div>
        </div>
      </div>

      {actions && (
        <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>
      )}
    </div>
  );
}
