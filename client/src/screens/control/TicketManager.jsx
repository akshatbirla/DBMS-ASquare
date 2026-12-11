import { Plus, Power, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { insightService } from '../../services/insightService';
import { orderService } from '../../services/orderService';
import { showService } from '../../services/showService';
import AppShell from '../../shell/AppShell';
import BreadcrumbTrail from '../../shell/BreadcrumbTrail';
import { formatMoney } from '../../utils/money';
import ConfirmSheet from '../../widgets/ConfirmSheet';
import SlideOver from '../../widgets/SlideOver';

export default function TicketManager() {
  const [tab, setTab] = useState('tickets');
  const [ticketSales, setTicketSales] = useState([]);
  const [promos, setPromos] = useState([]);
  const [shows, setShows] = useState([]);
  const [loading, setLoading] = useState(true);

  const [promoSheet, setPromoSheet] = useState(false);
  const [promoForm, setPromoForm] = useState({
    code: '',
    show_id: '',
    discount_kind: 'percent',
    discount_value: '10',
    usage_limit: '50',
    expires_at: '',
  });
  const [ticketSheet, setTicketSheet] = useState(false);
  const [ticketForm, setTicketForm] = useState({
    show_id: '',
    ticket_name: '',
    ticket_kind: 'paid',
    price: '199',
    quantity_limit: '100',
    per_order_limit: '4',
  });
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [busy, setBusy] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [ts, pr, sh] = await Promise.all([
        insightService.getTicketSales(),
        orderService.listPromos(),
        showService.listShows({ scope: 'control', limit: 50 }),
      ]);
      setTicketSales(ts || []);
      setPromos(pr || []);
      const showList = sh.items || [];
      setShows(showList);
      if (showList.length > 0 && !ticketForm.show_id) {
        setTicketForm((p) => ({ ...p, show_id: showList[0].id }));
      }
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleCreatePromo = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await orderService.createPromo({
        ...promoForm,
        show_id: promoForm.show_id || null,
        discount_value: Number(promoForm.discount_value),
        usage_limit: promoForm.usage_limit ? Number(promoForm.usage_limit) : null,
        expires_at: promoForm.expires_at ? new Date(promoForm.expires_at).toISOString() : null,
      });
      toast.success('Promo code created');
      setPromoSheet(false);
      await loadAll();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleCreateTicket = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await showService.createTicket(ticketForm.show_id, {
        ...ticketForm,
        price: Number(ticketForm.price),
        quantity_limit: ticketForm.quantity_limit ? Number(ticketForm.quantity_limit) : null,
        per_order_limit: Number(ticketForm.per_order_limit || 4),
      });
      toast.success('Ticket type created');
      setTicketSheet(false);
      await loadAll();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleTogglePromo = async (p) => {
    try {
      await orderService.updatePromo(p.id, { is_active: !p.is_active });
      toast.success(p.is_active ? 'Promo deactivated' : 'Promo activated');
      await loadAll();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setBusy(true);
    try {
      if (deleteTarget.type === 'promo') {
        await orderService.deletePromo(deleteTarget.id);
      } else {
        await showService.deleteTicket(deleteTarget.id);
      }
      toast.success('Deleted');
      setDeleteTarget(null);
      await loadAll();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <BreadcrumbTrail
              items={[
                { label: 'Overview', to: '/control/overview' },
                { label: 'Tickets & Promos' },
              ]}
            />
            <h1 className="font-display text-3xl sm:text-4xl font-extrabold uppercase text-[#F5F2EA]">
              Tickets &amp; Promo Codes
            </h1>
          </div>

          <button
            type="button"
            onClick={() => (tab === 'tickets' ? setTicketSheet(true) : setPromoSheet(true))}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#FFB020] text-[#0B0B0F] font-bold text-sm min-h-[48px]"
          >
            <Plus className="w-4 h-4" />
            {tab === 'tickets' ? 'New Ticket Tier' : 'New Promo Code'}
          </button>
        </div>

        {/* Tabs */}
        <div className="flex gap-2">
          {[
            { id: 'tickets', label: `Ticket Tiers (${ticketSales.length})` },
            { id: 'promos', label: `Promo Codes (${promos.length})` },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-5 py-2.5 rounded-full text-xs font-bold border ${
                tab === t.id
                  ? 'bg-[#FFB020] text-[#0B0B0F] border-[#FFB020]'
                  : 'bg-[#15151D] text-[#F5F2EA] border-white/10'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="h-48 bg-[#15151D] rounded-[20px] animate-pulse" />
        ) : tab === 'tickets' ? (
          <div className="space-y-3">
            {ticketSales.map((t) => (
              <div
                key={t.ticket_type_id}
                className="bg-[#15151D] border border-white/10 rounded-[20px] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <p className="font-display font-bold text-[#F5F2EA]">{t.ticket_name}</p>
                    <span className="px-2.5 py-0.5 rounded-full bg-[#0B0B0F] border border-white/10 text-[11px] uppercase text-[#9A97A3]">
                      {t.ticket_kind}
                    </span>
                  </div>
                  <p className="text-xs text-[#9A97A3] mt-1">{t.headline}</p>
                </div>
                <div className="flex flex-wrap items-center gap-4">
                  <div className="text-right">
                    <p className="font-mono text-sm font-bold text-[#FFB020]">
                      {formatMoney(t.price)}
                    </p>
                    <p className="text-xs text-[#9A97A3]">
                      Sold: {t.sold_qty} • Revenue: {formatMoney(t.revenue)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setDeleteTarget({ type: 'ticket', id: t.ticket_type_id, name: t.ticket_name })
                    }
                    className="p-2 rounded-full border border-red-500/40 text-red-400 hover:bg-red-500/10"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="space-y-3">
            {promos.map((p) => (
              <div
                key={p.id}
                className="bg-[#15151D] border border-white/10 rounded-[20px] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-base text-[#FFB020]">{p.code}</span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                        p.is_active
                          ? 'bg-[#2DD4BF]/15 text-[#2DD4BF]'
                          : 'bg-white/10 text-[#9A97A3]'
                      }`}
                    >
                      {p.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                  <p className="text-xs text-[#9A97A3] mt-1">
                    {p.discount_kind === 'percent'
                      ? `${p.discount_value}% off`
                      : `₹${p.discount_value} flat off`}{' '}
                    • Used {p.times_used}/{p.usage_limit ?? '∞'} •{' '}
                    {p.show_headline || 'All Shows'}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleTogglePromo(p)}
                    className="p-2 rounded-full bg-[#1D1D28] border border-white/10 hover:border-[#FFB020]"
                  >
                    <Power className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget({ type: 'promo', id: p.id, name: p.code })}
                    className="p-2 rounded-full border border-red-500/40 text-red-400 hover:bg-red-500/10"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <SlideOver
        open={promoSheet}
        onClose={() => setPromoSheet(false)}
        title="Create Promo Code"
      >
        <form onSubmit={handleCreatePromo} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#9A97A3] mb-1.5">Code *</label>
            <input
              type="text"
              value={promoForm.code}
              onChange={(e) => setPromoForm({ ...promoForm, code: e.target.value.toUpperCase() })}
              placeholder="FEST20"
              className="w-full bg-[#0B0B0F] border border-white/10 rounded-full px-4 py-3 text-sm font-mono text-[#F5F2EA]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#9A97A3] mb-1.5">
              Scope (Optional Show)
            </label>
            <select
              value={promoForm.show_id}
              onChange={(e) => setPromoForm({ ...promoForm, show_id: e.target.value })}
              className="w-full bg-[#0B0B0F] border border-white/10 rounded-full px-4 py-3 text-sm text-[#F5F2EA]"
            >
              <option value="">Global (All Shows)</option>
              {shows.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.headline}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#9A97A3] mb-1.5">Kind</label>
              <select
                value={promoForm.discount_kind}
                onChange={(e) => setPromoForm({ ...promoForm, discount_kind: e.target.value })}
                className="w-full bg-[#0B0B0F] border border-white/10 rounded-full px-4 py-3 text-sm text-[#F5F2EA]"
              >
                <option value="percent">Percent (%)</option>
                <option value="flat">Flat (₹)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#9A97A3] mb-1.5">Value</label>
              <input
                type="number"
                min="1"
                value={promoForm.discount_value}
                onChange={(e) => setPromoForm({ ...promoForm, discount_value: e.target.value })}
                className="w-full bg-[#0B0B0F] border border-white/10 rounded-full px-4 py-3 text-sm text-[#F5F2EA]"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#9A97A3] mb-1.5">
                Usage Limit
              </label>
              <input
                type="number"
                min="1"
                value={promoForm.usage_limit}
                onChange={(e) => setPromoForm({ ...promoForm, usage_limit: e.target.value })}
                className="w-full bg-[#0B0B0F] border border-white/10 rounded-full px-4 py-3 text-sm text-[#F5F2EA]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#9A97A3] mb-1.5">Expires</label>
              <input
                type="datetime-local"
                value={promoForm.expires_at}
                onChange={(e) => setPromoForm({ ...promoForm, expires_at: e.target.value })}
                className="w-full bg-[#0B0B0F] border border-white/10 rounded-full px-4 py-3 text-sm text-[#F5F2EA]"
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={busy}
            className="w-full py-3.5 rounded-full bg-[#FFB020] text-[#0B0B0F] font-bold text-sm"
          >
            {busy ? 'Creating...' : 'Create Promo'}
          </button>
        </form>
      </SlideOver>

      <SlideOver
        open={ticketSheet}
        onClose={() => setTicketSheet(false)}
        title="Add Ticket Tier"
      >
        <form onSubmit={handleCreateTicket} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#9A97A3] mb-1.5">Show *</label>
            <select
              value={ticketForm.show_id}
              onChange={(e) => setTicketForm({ ...ticketForm, show_id: e.target.value })}
              className="w-full bg-[#0B0B0F] border border-white/10 rounded-full px-4 py-3 text-sm text-[#F5F2EA]"
            >
              {shows.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.headline}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#9A97A3] mb-1.5">
              Tier Name *
            </label>
            <input
              type="text"
              value={ticketForm.ticket_name}
              onChange={(e) => setTicketForm({ ...ticketForm, ticket_name: e.target.value })}
              placeholder="VIP Front Row"
              className="w-full bg-[#0B0B0F] border border-white/10 rounded-full px-4 py-3 text-sm text-[#F5F2EA]"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#9A97A3] mb-1.5">Kind</label>
              <select
                value={ticketForm.ticket_kind}
                onChange={(e) => setTicketForm({ ...ticketForm, ticket_kind: e.target.value })}
                className="w-full bg-[#0B0B0F] border border-white/10 rounded-full px-4 py-3 text-sm text-[#F5F2EA]"
              >
                <option value="free">Free</option>
                <option value="paid">Paid</option>
                <option value="tiered">Tiered</option>
                <option value="donation">Donation</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#9A97A3] mb-1.5">Price (₹)</label>
              <input
                type="number"
                min="0"
                value={ticketForm.price}
                onChange={(e) => setTicketForm({ ...ticketForm, price: e.target.value })}
                className="w-full bg-[#0B0B0F] border border-white/10 rounded-full px-4 py-3 text-sm text-[#F5F2EA]"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#9A97A3] mb-1.5">
                Quantity Limit
              </label>
              <input
                type="number"
                min="1"
                value={ticketForm.quantity_limit}
                onChange={(e) => setTicketForm({ ...ticketForm, quantity_limit: e.target.value })}
                className="w-full bg-[#0B0B0F] border border-white/10 rounded-full px-4 py-3 text-sm text-[#F5F2EA]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#9A97A3] mb-1.5">
                Per-Order Max
              </label>
              <input
                type="number"
                min="1"
                value={ticketForm.per_order_limit}
                onChange={(e) => setTicketForm({ ...ticketForm, per_order_limit: e.target.value })}
                className="w-full bg-[#0B0B0F] border border-white/10 rounded-full px-4 py-3 text-sm text-[#F5F2EA]"
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={busy}
            className="w-full py-3.5 rounded-full bg-[#FFB020] text-[#0B0B0F] font-bold text-sm"
          >
            {busy ? 'Saving...' : 'Create Ticket Tier'}
          </button>
        </form>
      </SlideOver>

      <ConfirmSheet
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={busy}
        title="Confirm delete"
        message={`Delete "${deleteTarget?.name}"?`}
        confirmLabel="Delete"
      />
    </AppShell>
  );
}
