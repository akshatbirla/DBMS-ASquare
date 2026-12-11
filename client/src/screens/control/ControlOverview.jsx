import {
  BarChart3,
  CalendarDays,
  CheckSquare,
  PlusCircle,
  Receipt,
  Ticket,
  Users,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { toast } from 'sonner';
import { insightService } from '../../services/insightService';
import AppShell from '../../shell/AppShell';
import BreadcrumbTrail from '../../shell/BreadcrumbTrail';
import { formatDateTime } from '../../utils/formatDay';
import { formatMoney } from '../../utils/money';
import BentoStat from '../../widgets/BentoStat';
import PosterCard from '../../widgets/PosterCard';
import StatusPill from '../../widgets/StatusPill';

export default function ControlOverview() {
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    insightService
      .getOverview()
      .then(setOverview)
      .catch((err) => toast.error(err.message))
      .finally(() => setLoading(false));
  }, []);

  const totals = overview?.totals || {
    total_shows: 0,
    open_shows: 0,
    active_bookings: 0,
    active_guests: 0,
    total_revenue: 0,
    avg_fill_pct: 0,
    avg_turnout_pct: 0,
  };

  return (
    <AppShell>
      <div className="space-y-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <BreadcrumbTrail items={[{ label: 'Control Overview' }]} />
            <p className="text-xs uppercase tracking-widest text-[#FFB020] font-semibold">
              Control Room
            </p>
            <h1 className="font-display text-3xl sm:text-5xl font-extrabold uppercase text-[#F5F2EA] mt-1">
              Festival Pulse
            </h1>
          </div>
          <Link
            to="/control/shows/new"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#FFB020] hover:bg-[#E69E00] text-[#0B0B0F] font-bold text-sm min-h-[48px]"
          >
            <PlusCircle className="w-4 h-4" />
            New Show Wizard
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-6 h-48 bg-[#15151D] rounded-[20px] animate-pulse" />
            <div className="lg:col-span-6 h-48 bg-[#15151D] rounded-[20px] animate-pulse" />
          </div>
        ) : (
          <>
            {/* Asymmetric Bento Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <BentoStat
                className="lg:col-span-5"
                label="Collected Revenue"
                value={formatMoney(totals.total_revenue)}
                hint={`${totals.active_bookings} active passes across ${totals.total_shows} shows (${totals.open_shows} live)`}
                accent
                icon={Receipt}
              >
                <div className="flex flex-wrap gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => navigate('/control/shows/new')}
                    className="px-4 py-2 rounded-full bg-[#FFB020] text-[#0B0B0F] text-xs font-bold"
                  >
                    + New Show
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('/control/orders')}
                    className="px-4 py-2 rounded-full bg-[#0B0B0F] border border-white/10 text-xs font-semibold text-[#F5F2EA]"
                  >
                    Manage Orders
                  </button>
                </div>
              </BentoStat>

              <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-5">
                <BentoStat
                  label="Total Shows"
                  value={totals.total_shows}
                  hint={`${totals.open_shows} open/live`}
                  icon={CalendarDays}
                />
                <BentoStat
                  label="Active Bookings"
                  value={totals.active_bookings}
                  hint={`${totals.avg_fill_pct}% avg fill`}
                  icon={Ticket}
                />
                <BentoStat
                  label="Gate Turnout"
                  value={`${totals.avg_turnout_pct}%`}
                  hint={`${totals.active_guests} active guests`}
                  icon={CheckSquare}
                />
              </div>
            </div>

            {/* Quick Tiles */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <Link
                to="/control/venues"
                className="bg-[#15151D] border border-white/10 hover:border-[#FFB020] rounded-[20px] p-5 transition-colors"
              >
                <CalendarDays className="w-6 h-6 text-[#FFB020] mb-3" />
                <p className="font-display font-bold text-sm text-[#F5F2EA]">Venues</p>
                <p className="text-xs text-[#9A97A3] mt-1">Physical &amp; online</p>
              </Link>
              <Link
                to="/control/tickets"
                className="bg-[#15151D] border border-white/10 hover:border-[#FFB020] rounded-[20px] p-5 transition-colors"
              >
                <Ticket className="w-6 h-6 text-[#FFB020] mb-3" />
                <p className="font-display font-bold text-sm text-[#F5F2EA]">Tickets &amp; Promos</p>
                <p className="text-xs text-[#9A97A3] mt-1">Tiers &amp; discounts</p>
              </Link>
              <Link
                to="/control/people"
                className="bg-[#15151D] border border-white/10 hover:border-[#FFB020] rounded-[20px] p-5 transition-colors"
              >
                <Users className="w-6 h-6 text-[#FFB020] mb-3" />
                <p className="font-display font-bold text-sm text-[#F5F2EA]">People</p>
                <p className="text-xs text-[#9A97A3] mt-1">Admins, crew, guests</p>
              </Link>
              <Link
                to="/control/insights"
                className="bg-[#15151D] border border-white/10 hover:border-[#FFB020] rounded-[20px] p-5 transition-colors"
              >
                <BarChart3 className="w-6 h-6 text-[#FFB020] mb-3" />
                <p className="font-display font-bold text-sm text-[#F5F2EA]">Insights</p>
                <p className="text-xs text-[#9A97A3] mt-1">Sales &amp; CSV export</p>
              </Link>
            </div>

            {/* Sales by Month Chart + Recent Orders */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-6 bg-[#15151D] border border-white/10 rounded-[20px] p-6">
                <h2 className="font-display text-lg font-bold uppercase text-[#F5F2EA] mb-4">
                  Bookings by Month
                </h2>
                <div className="h-56">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={overview?.monthlyTrend || []}>
                      <XAxis dataKey="month" stroke="#9A97A3" fontSize={12} />
                      <YAxis stroke="#9A97A3" fontSize={12} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#0B0B0F',
                          borderColor: 'rgba(255,255,255,0.1)',
                          borderRadius: '12px',
                          color: '#F5F2EA',
                        }}
                      />
                      <Bar dataKey="total_bookings" fill="#FFB020" radius={[8, 8, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="lg:col-span-6 bg-[#15151D] border border-white/10 rounded-[20px] p-6">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="font-display text-lg font-bold uppercase text-[#F5F2EA]">
                    Recent Orders
                  </h2>
                  <Link
                    to="/control/orders"
                    className="text-xs font-semibold text-[#FFB020] hover:underline"
                  >
                    All Orders
                  </Link>
                </div>
                <div className="space-y-2.5">
                  {(overview?.recentOrders || []).slice(0, 5).map((o) => (
                    <div
                      key={o.order_id}
                      className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-[#0B0B0F] border border-white/10"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#F5F2EA] truncate">
                          {o.display_name} — {o.headline}
                        </p>
                        <p className="text-[11px] text-[#9A97A3]">
                          {formatDateTime(o.created_at)}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-mono text-xs font-bold text-[#FFB020]">
                          {formatMoney(o.total_amount)}
                        </span>
                        <StatusPill status={o.pay_state} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Top Shows Poster Row */}
            {overview?.topShows?.length > 0 && (
              <section>
                <div className="flex items-center justify-between mb-4">
                  <h2 className="font-display text-xl font-bold uppercase text-[#F5F2EA]">
                    Top Shows
                  </h2>
                  <Link
                    to="/control/shows"
                    className="text-xs font-semibold text-[#FFB020] hover:underline"
                  >
                    All Shows
                  </Link>
                </div>
                <div className="flex gap-5 overflow-x-auto pb-3">
                  {overview.topShows.map((s) => (
                    <div key={s.show_id} className="w-[240px] shrink-0">
                      <PosterCard
                        show={{ ...s, id: s.show_id }}
                        to={`/control/shows/${s.show_id}`}
                      />
                    </div>
                  ))}
                </div>
              </section>
            )}
          </>
        )}
      </div>
    </AppShell>
  );
}
