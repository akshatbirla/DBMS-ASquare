import { Minus, Plus } from 'lucide-react';
import { formatMoney } from '../utils/money';

export default function AddonRow({ addon, quantity = 0, onChange }) {
  const outOfStock = addon.stock_limit !== null && addon.stock_limit <= 0;
  const maxStock = addon.stock_limit !== null ? addon.stock_limit : 10;

  return (
    <div className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-[#0B0B0F] border border-white/10">
      <div className="min-w-0">
        <p className="text-xs font-semibold text-[#F5F2EA] truncate">{addon.addon_name}</p>
        <p className="text-[11px] text-[#9A97A3]">
          <span className="font-mono text-[#FFB020]">{formatMoney(addon.addon_price)}</span>
          {addon.stock_limit !== null && ` • ${addon.stock_limit} left`}
        </p>
      </div>

      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          disabled={quantity <= 0}
          onClick={() => onChange(addon.id, Math.max(0, quantity - 1))}
          aria-label={`Remove ${addon.addon_name}`}
          className="w-8 h-8 rounded-full bg-[#15151D] border border-white/10 flex items-center justify-center text-[#F5F2EA] disabled:opacity-30"
        >
          <Minus className="w-3 h-3" />
        </button>
        <span className="w-6 text-center font-mono text-xs font-bold text-[#F5F2EA]">
          {quantity}
        </span>
        <button
          type="button"
          disabled={outOfStock || quantity >= maxStock}
          onClick={() => onChange(addon.id, Math.min(maxStock, quantity + 1))}
          aria-label={`Add ${addon.addon_name}`}
          className="w-8 h-8 rounded-full bg-[#15151D] border border-white/15 hover:border-[#FFB020] flex items-center justify-center text-[#F5F2EA] disabled:opacity-30"
        >
          <Plus className="w-3 h-3" />
        </button>
      </div>
    </div>
  );
}
