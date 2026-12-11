import { Minus, Plus, Sparkles } from 'lucide-react';
import { formatDateTime } from '../utils/formatDay';
import { formatMoney } from '../utils/money';

export default function TicketTierCard({
  ticket,
  quantity = 0,
  donationAmount,
  onQuantityChange,
  onDonationChange,
  disabled = false,
}) {
  const remaining = ticket.remaining ?? 0;
  const now = new Date();
  const notStarted = ticket.sale_start && now < new Date(ticket.sale_start);
  const ended = ticket.sale_end && now > new Date(ticket.sale_end);
  const soldOut = remaining <= 0;
  const maxAllowed = Math.min(ticket.per_order_limit || 10, remaining);
  const isLocked = disabled || notStarted || ended || soldOut;

  return (
    <div
      className={`rounded-2xl p-4 border transition-colors ${
        quantity > 0
          ? 'bg-[#1D1D28] border-[#FFB020]'
          : 'bg-[#0B0B0F] border-white/10'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-display font-bold text-sm text-[#F5F2EA]">
              {ticket.ticket_name}
            </p>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-[#15151D] border border-white/10 text-[#9A97A3]">
              {ticket.ticket_kind}
            </span>
            {ticket.is_hidden && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#FFB020]/15 text-[#FFB020]">
                <Sparkles className="w-3 h-3" />
                Unlocked
              </span>
            )}
          </div>
          <p className="text-xs text-[#9A97A3] mt-1">
            {soldOut
              ? 'Sold Out'
              : notStarted
                ? `Sales start ${formatDateTime(ticket.sale_start)}`
                : ended
                  ? 'Sale window ended'
                  : `${remaining} left • max ${ticket.per_order_limit} per order`}
          </p>
        </div>

        <p className="font-mono font-bold text-base text-[#FFB020] shrink-0">
          {ticket.ticket_kind === 'donation' ? 'Pay what you want' : formatMoney(ticket.price)}
        </p>
      </div>

      {ticket.ticket_kind === 'donation' && quantity > 0 && (
        <div className="mt-3 pt-3 border-t border-white/10">
          <label className="block text-[11px] text-[#9A97A3] mb-1">
            Donation Amount (₹{ticket.min_donation ?? 0} – ₹{ticket.max_donation ?? 'Any'})
          </label>
          <input
            type="number"
            min={ticket.min_donation ?? 0}
            max={ticket.max_donation ?? undefined}
            value={donationAmount ?? ticket.price}
            onChange={(e) => onDonationChange(ticket.id, e.target.value)}
            className="w-full bg-[#15151D] border border-white/15 focus:border-[#FFB020] rounded-full px-3.5 py-2 text-xs font-mono text-[#F5F2EA] focus:outline-none"
          />
        </div>
      )}

      <div className="flex items-center justify-end gap-2 mt-3">
        <button
          type="button"
          disabled={quantity <= 0}
          onClick={() => onQuantityChange(ticket.id, Math.max(0, quantity - 1))}
          aria-label={`Decrease ${ticket.ticket_name}`}
          className="w-9 h-9 rounded-full bg-[#15151D] border border-white/10 flex items-center justify-center text-[#F5F2EA] disabled:opacity-30 hover:border-[#FFB020]"
        >
          <Minus className="w-3.5 h-3.5" />
        </button>
        <span className="w-7 text-center font-mono text-sm font-bold text-[#F5F2EA]">
          {quantity}
        </span>
        <button
          type="button"
          disabled={isLocked || quantity >= maxAllowed}
          onClick={() => onQuantityChange(ticket.id, Math.min(maxAllowed, quantity + 1))}
          aria-label={`Increase ${ticket.ticket_name}`}
          className="w-9 h-9 rounded-full bg-[#FFB020] text-[#0B0B0F] flex items-center justify-center font-bold disabled:opacity-30 hover:bg-[#E69E00]"
        >
          <Plus className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
