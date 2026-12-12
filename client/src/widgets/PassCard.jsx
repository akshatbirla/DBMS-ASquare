import { Calendar, MapPin, Ticket } from 'lucide-react';
import { Link } from 'react-router-dom';
import { formatGateTime, formatRupees, formatShowDay } from '../utils/formatDay';
import { formatPassLabel } from '../utils/passCode';
import StatusPill from './StatusPill';
import CopyPassButton from './CopyPassButton';

const FALLBACK_THUMB =
  'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=400&q=80';

export default function PassCard({ pass, onCancel }) {
  const today = new Date().toISOString().slice(0, 10);
  const showDay = pass.show_day ? new Date(pass.show_day).toISOString().slice(0, 10) : '';
  const canCancel =
    pass.booking_state === 'booked' &&
    showDay >= today &&
    !['happening', 'wrapped', 'called_off'].includes(pass.show_status);

  return (
    <div className="bg-[#171724] border border-[#2A2A40] rounded-[20px] p-5 flex flex-col sm:flex-row gap-5 justify-between shadow-deep">
      <div className="flex gap-4 min-w-0">
        <img
          src={pass.poster_url || FALLBACK_THUMB}
          alt={pass.headline}
          className="w-20 h-24 rounded-2xl object-cover bg-[#1F1F30] border border-[#2A2A40] shrink-0"
        />
        <div className="min-w-0 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <StatusPill status={pass.booking_state} />
            {pass.show_status === 'called_off' && <StatusPill status="called_off" />}
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-[#1F1F30] text-[#9A9AB0] border border-[#2A2A40]">
              {formatRupees(pass.ticket_price)}
            </span>
          </div>
          <Link
            to={`/show/${pass.show_id}`}
            className="font-display text-lg font-bold text-[#F5F2EA] hover:text-[#FFB020] transition-colors block truncate"
          >
            {pass.headline}
          </Link>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#9A9AB0]">
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-[#FFB020]" />
              {formatShowDay(pass.show_day)} {pass.gates_open ? `• ${formatGateTime(pass.gates_open)}` : ''}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-[#FFB020]" />
              {pass.place}
            </span>
          </div>
        </div>
      </div>

      <div className="flex sm:flex-col items-center sm:items-end justify-between gap-3 border-t sm:border-t-0 sm:border-l border-[#2A2A40] pt-4 sm:pt-0 sm:pl-5 shrink-0">
        <div className="text-left sm:text-right">
          <p className="text-[11px] uppercase tracking-wider text-[#9A9AB0]">Pass Code</p>
          <div className="flex items-center gap-2 mt-1">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#0B0B14] border border-[#FFB020]/40 text-[#FFB020] font-mono text-sm font-bold">
              <Ticket className="w-3.5 h-3.5" />
              <span>{formatPassLabel(pass.pass_code)}</span>
            </div>
            <CopyPassButton code={pass.pass_code} />
          </div>
        </div>
        {canCancel && onCancel && (
          <button
            type="button"
            onClick={() => onCancel(pass)}
            className="px-4 py-2 rounded-full border border-[#F87171]/40 text-[#F87171] hover:bg-[#F87171]/10 text-xs font-semibold transition-colors min-h-[40px]"
          >
            Cancel Pass
          </button>
        )}
      </div>
    </div>
  );
}
