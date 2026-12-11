import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { orderService } from '../../services/orderService';
import AppShell from '../../shell/AppShell';
import { formatDateTime } from '../../utils/formatDay';
import { formatMoney } from '../../utils/money';
import EmptyArena from '../../widgets/EmptyArena';
import StatusPill from '../../widgets/StatusPill';

export default function MyOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    orderService
      .getMyOrders()
      .then((res) => setOrders(res || []))
      .catch((err) => toast.error(err.message))
      .finally(() => setLoading(false));
  }, []);

  return (
    <AppShell>
      <div className="space-y-6 max-w-4xl">
        <div>
          <p className="text-xs uppercase tracking-widest text-[#FFB020] font-semibold">
            Billing &amp; History
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold uppercase text-[#F5F2EA] mt-1">
            My Orders
          </h1>
        </div>

        {loading ? (
          <div className="space-y-3">
            {[1, 2].map((n) => (
              <div key={n} className="h-24 bg-[#15151D] rounded-[20px] animate-pulse" />
            ))}
          </div>
        ) : orders.length === 0 ? (
          <EmptyArena title="No orders yet" subtitle="Your checkout orders will appear here." />
        ) : (
          <div className="space-y-3.5">
            {orders.map((o) => (
              <div
                key={o.order_id}
                className="bg-[#15151D] border border-white/10 rounded-[20px] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusPill status={o.pay_state} />
                    {o.promo_code && (
                      <span className="text-[11px] font-mono px-2.5 py-0.5 rounded-full bg-[#0B0B0F] border border-white/10 text-[#2DD4BF]">
                        {o.promo_code}
                      </span>
                    )}
                  </div>
                  <Link
                    to={`/show/${o.show_id}`}
                    className="font-display text-lg font-bold text-[#F5F2EA] hover:text-[#FFB020] block"
                  >
                    {o.headline}
                  </Link>
                  <p className="text-xs text-[#9A97A3]">
                    {o.items_count} pass(es) • {formatDateTime(o.created_at)}
                  </p>
                </div>

                <div className="text-left sm:text-right">
                  <p className="font-mono text-xl font-bold text-[#FFB020]">
                    {formatMoney(o.total_amount)}
                  </p>
                  {Number(o.discount_amount) > 0 && (
                    <p className="text-xs text-[#2DD4BF]">
                      Saved {formatMoney(o.discount_amount)}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
