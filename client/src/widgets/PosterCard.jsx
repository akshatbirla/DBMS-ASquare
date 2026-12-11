import { Calendar, MapPin } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { formatShowDay } from '../utils/formatDay';
import { formatMoney } from '../utils/money';
import SeatMeter from './SeatMeter';
import StatusPill from './StatusPill';

export default function PosterCard({ show, to }) {
  const [imgError, setImgError] = useState(false);
  const target = to || `/show/${show.id}`;
  const initials = (show.headline || 'FE')
    .split(' ')
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();

  return (
    <Link
      to={target}
      className="group block bg-[#15151D] border border-white/10 hover:border-[#FFB020]/60 rounded-[20px] overflow-hidden shadow-deep transition-all duration-200 hover:-translate-y-1"
    >
      <div className="relative aspect-[3/4] bg-[#1D1D28] overflow-hidden">
        {!show.poster_url || imgError ? (
          <div className="w-full h-full bg-[#15151D] flex items-center justify-center">
            <span className="font-display text-5xl font-extrabold text-[#FFB020]/30">
              {initials}
            </span>
          </div>
        ) : (
          <img
            src={show.poster_url}
            alt={show.headline}
            loading="lazy"
            onError={() => setImgError(true)}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[#0B0B0F] via-[#0B0B0F]/35 to-transparent" />
        <div className="absolute top-3.5 left-3.5 right-3.5 flex items-center justify-between gap-2">
          <span
            className="px-3 py-1 rounded-full text-xs font-semibold bg-[#0B0B0F]/80 backdrop-blur-sm border border-white/10 text-[#F5F2EA]"
            style={{ borderColor: show.tag_colour ? `${show.tag_colour}66` : undefined }}
          >
            {show.tag_name}
          </span>
          <StatusPill status={show.show_status} />
        </div>
        <div className="absolute bottom-3.5 left-4 right-4 flex items-end justify-between gap-2">
          <span className="px-3.5 py-1.5 rounded-full bg-[#FFB020] text-[#0B0B0F] font-mono text-xs font-bold">
            {Number(show.ticket_price) > 0 ? `From ${formatMoney(show.ticket_price)}` : 'Free'}
          </span>
        </div>
      </div>

      <div className="p-5 space-y-3">
        <h3 className="font-display text-lg font-bold uppercase text-[#F5F2EA] line-clamp-1 group-hover:text-[#FFB020] transition-colors">
          {show.headline}
        </h3>
        <div className="space-y-1.5 text-xs text-[#9A97A3]">
          <div className="flex items-center gap-2">
            <Calendar className="w-3.5 h-3.5 text-[#FFB020] shrink-0" />
            <span>{formatShowDay(show.show_day)}</span>
          </div>
          <div className="flex items-center gap-2">
            <MapPin className="w-3.5 h-3.5 text-[#FFB020] shrink-0" />
            <span className="truncate">{show.place}</span>
          </div>
        </div>
        <SeatMeter
          freeSeats={show.free_seats ?? show.seat_limit}
          seatLimit={show.seat_limit}
          compact
        />
      </div>
    </Link>
  );
}
