import { CheckCircle2, Eye, RotateCcw } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { useDebounce } from '../../hooks/useDebounce';
import { orderService } from '../../services/orderService';
import AppShell from '../../shell/AppShell';
import BreadcrumbTrail from '../../shell/BreadcrumbTrail';
import { formatDateTime } from '../../utils/formatDay';
import { formatMoney } from '../../utils/money';
import BottomSheet from '../../widgets/BottomSheet';
import EmptyArena from '../../widgets/EmptyArena';
import Pagination from '../../widgets/Pagination';
import SearchPill from '../../widgets/SearchPill';
import SlideOver from '../../widgets/SlideOver';
import StatusPill from '../../widgets/StatusPill';

export default function OrderManager() {
  const [orders, setOrders] = useState([]);
  const [pageInfo, setPageInfo] = useState(null);
  const [q, setQ] = useState('');
  const [payState, setPayState] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  const [detailOrder, setDetailOrder] = useState(null);
  const [refundTarget, setRefundTarget] = useState(null);
  const [refundForm, setRefundForm] = useState({ amount: '', kind: 'full', reason: '' });
  const [busy, setBusy] = useState(false);

  const debouncedQ = useDebounce(q, 300);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await orderService.listOrders({
        q: debouncedQ || undefined,
        payState: payState || undefined,
        page,
        limit: 12,
      });
      setOrders(res.items || []);
      setPageInfo(res.pageInfo);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [debouncedQ, payState, page]);

  useEffect(() => {
    load();
  }, [load]);

  const handleMarkPaid = async (orderId) => {
    try {
      await orderService.markPaid(orderId);
      toast.success('Order marked Paid offline');
      await load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const openDetail = async (orderId) => {
    try {
      setDetailOrder(await orderService.getOrderDetail(orderId));
    } catch (err) {
      toast.error(err.message);
    }
  };

  const openRefund = (o) => {
    setRefundTarget(o);
    setRefundForm({ amount: String(o.total_amount), kind: 'full', reason: '' });
  };

  const handleRefundSubmit = async (e) => {
    e.preventDefault();
    if (!refundTarget) return;
    setBusy(true);
    try {
      await orderService.refundOrder(refundTarget.order_id, {
        amount: Number(refundForm.amount),
        kind: refundForm.kind,
        reason: refundForm.reason,
      });
      toast.success('Refund processed');
      setRefundTarget(null);
      await load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AppShell>
      <div className="space-y-6">
        <div>
          <BreadcrumbTrail
            items={[
              { label: 'Overview', to: '/control/overview' },
              { label: 'Orders' },
            ]}
          />
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold uppercase text-[#F5F2EA]">
            Order Manager
          </h1>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <SearchPill
            value={q}
            onChange={(v) => {
              setQ(v);
              setPage(1);
            }}
            placeholder="Search guest, email, show..."
            className="flex-1"
          />
          <select
            value={payState}
            onChange={(e) => {
              setPayState(e.target.value);
              setPage(1);
            }}
            className="bg-[#15151D] border border-white/10 rounded-full px-4 py-2.5 text-sm text-[#F5F2EA]"
          >
            <option value="">All Pay States</option>
            <option value="pending">Pending</option>
            <option value="paid">Paid</option>
            <option value="free">Free</option>
            <option value="partially_refunded">Partial Refund</option>
            <option value="refunded">Refunded</option>
          </select>
        </div>

        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-20 bg-[#15151D] rounded-[20px] animate-pulse" />
            ))}
          </div>
        ) : orders.length === 0 ? (
          <EmptyArena title="No orders found" subtitle="Adjust your filters." />
        ) : (
          <>
            <div className="space-y-3">
              {orders.map((o) => (
                <div
                  key={o.order_id}
                  className="bg-[#15151D] border border-white/10 rounded-[20px] p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusPill status={o.pay_state} />
                      <span className="font-mono text-sm font-bold text-[#FFB020]">
                        {formatMoney(o.total_amount)}
                      </span>
                    </div>
                    <p className="font-display font-bold text-[#F5F2EA] mt-1">
                      {o.display_name} — {o.headline}
                    </p>
                    <p className="text-xs text-[#9A97A3]">
                      {o.email} • {o.items_count} item(s) • {formatDateTime(o.created_at)}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openDetail(o.order_id)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#1D1D28] border border-white/10 hover:border-[#FFB020] text-xs font-semibold text-[#F5F2EA]"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      Details
                    </button>
                    {o.pay_state === 'pending' && (
                      <button
                        type="button"
                        onClick={() => handleMarkPaid(o.order_id)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#2DD4BF] text-[#0B0B0F] text-xs font-bold"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Mark Paid
                      </button>
                    )}
                    {['paid', 'partially_refunded'].includes(o.pay_state) &&
                      Number(o.total_amount) > 0 && (
                        <button
                          type="button"
                          onClick={() => openRefund(o)}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-red-500/40 text-red-400 hover:bg-red-500/10 text-xs font-semibold"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          Refund
                        </button>
                      )}
                  </div>
                </div>
              ))}
            </div>
            <Pagination pageInfo={pageInfo} onPageChange={setPage} />
          </>
        )}
      </div>

      {/* Order Detail SlideOver */}
      <SlideOver
        open={Boolean(detailOrder)}
        onClose={() => setDetailOrder(null)}
        title="Order Details"
        subtitle={detailOrder?.headline}
      >
        {detailOrder && (
          <div className="space-y-5 text-sm">
            <div className="p-4 rounded-2xl bg-[#0B0B0F] border border-white/10 space-y-1">
              <p className="font-bold text-[#F5F2EA]">{detailOrder.display_name}</p>
              <p className="text-xs text-[#9A97A3]">{detailOrder.email}</p>
              <div className="pt-2">
                <StatusPill status={detailOrder.pay_state} />
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase text-[#9A97A3]">Ticket Items</p>
              {detailOrder.items?.map((it) => (
                <div
                  key={it.id}
                  className="flex justify-between p-3 rounded-xl bg-[#0B0B0F] border border-white/10 text-xs"
                >
                  <span>
                    {it.quantity} × {it.ticket_name}
                  </span>
                  <span className="font-mono text-[#FFB020]">{formatMoney(it.line_total)}</span>
                </div>
              ))}
            </div>

            {detailOrder.bookings?.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase text-[#9A97A3]">Pass Codes</p>
                {detailOrder.bookings.map((b) => (
                  <div
                    key={b.id}
                    className="flex items-center justify-between p-3 rounded-xl bg-[#0B0B0F] border border-white/10"
                  >
                    <span className="font-mono text-xs font-bold text-[#FFB020]">
                      {b.pass_code}
                    </span>
                    <StatusPill status={b.booking_state} />
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </SlideOver>

      {/* Refund BottomSheet */}
      <BottomSheet
        open={Boolean(refundTarget)}
        onClose={() => setRefundTarget(null)}
        title="Process Refund"
        subtitle={refundTarget ? `${refundTarget.display_name} • ${refundTarget.headline}` : ''}
      >
        <form onSubmit={handleRefundSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#9A97A3] mb-1.5">Kind</label>
              <select
                value={refundForm.kind}
                onChange={(e) => setRefundForm({ ...refundForm, kind: e.target.value })}
                className="w-full bg-[#0B0B0F] border border-white/10 rounded-full px-4 py-3 text-sm text-[#F5F2EA]"
              >
                <option value="full">Full (cancels passes)</option>
                <option value="partial">Partial</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#9A97A3] mb-1.5">
                Amount (₹)
              </label>
              <input
                type="number"
                step="0.01"
                min="1"
                max={refundTarget?.total_amount}
                value={refundForm.amount}
                onChange={(e) => setRefundForm({ ...refundForm, amount: e.target.value })}
                className="w-full bg-[#0B0B0F] border border-white/10 rounded-full px-4 py-3 text-sm text-[#F5F2EA]"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#9A97A3] mb-1.5">Reason</label>
            <input
              type="text"
              value={refundForm.reason}
              onChange={(e) => setRefundForm({ ...refundForm, reason: e.target.value })}
              placeholder="Student cancellation / discount adjustment"
              className="w-full bg-[#0B0B0F] border border-white/10 rounded-full px-4 py-3 text-sm text-[#F5F2EA]"
            />
          </div>
          <button
            type="submit"
            disabled={busy}
            className="w-full py-3.5 rounded-full bg-red-500 text-[#0B0B0F] font-bold text-sm"
          >
            {busy ? 'Processing...' : 'Confirm Refund'}
          </button>
        </form>
      </BottomSheet>
    </AppShell>
  );
}
