import { Download } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { toast } from 'sonner';
import { insightService } from '../../services/insightService';
import AppShell from '../../shell/AppShell';
import BreadcrumbTrail from '../../shell/BreadcrumbTrail';
import { triggerCsvBlobDownload } from '../../utils/csvDownload';
import { formatMoney } from '../../utils/money';
import SeatMeter from '../../widgets/SeatMeter';
import StatusPill from '../../widgets/StatusPill';

export default function Insights() {
  const [showNumbers, setShowNumbers] = useState([]);
  const [ticketSales, setTicketSales] = useState([]);
  const [promoUsage, setPromoUsage] = useState([]);
  const [tagWise, setTagWise] = useState([]);
  const [monthly, setMonthly] = useState([]);
  const [checkin, setCheckin] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      insightService.getShowNumbers(),
      insightService.getTicketSales(),
      insightService.getPromoUsage(),
      insightService.getTagWise(),
      insightService.getMonthlyBookings(),
      insightService.getCheckinNumbers(),
    ])
      .then(([s, ts, pu, t, m, c]) => {
        setShowNumbers(s || []);
        setTicketSales(ts || []);
        setPromoUsage(pu || []);
        setTagWise(t || []);
        setMonthly(m || []);
        setCheckin(c || []);
      })
      .catch((err) => toast.error(err.message))
      .finally(() => setLoading(false));
  }, []);

  const exportCsv = async (type) => {
    try {
      const blob = await insightService.downloadCsv(type);
      triggerCsvBlobDownload(blob, `festora-${type}.csv`);
      toast.success(`Downloaded festora-${type}.csv`);
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <AppShell>
      <div className="space-y-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <BreadcrumbTrail
              items={[
                { label: 'Overview', to: '/control/overview' },
                { label: 'Insights' },
              ]}
            />
            <h1 className="font-display text-3xl sm:text-4xl font-extrabold uppercase text-[#F5F2EA]">
              SQL Insights &amp; Reports
            </h1>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => exportCsv('bookings')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#15151D] border border-white/10 hover:border-[#FFB020] text-xs font-semibold text-[#F5F2EA]"
            >
              <Download className="w-4 h-4 text-[#FFB020]" />
              Bookings CSV
            </button>
            <button
              type="button"
              onClick={() => exportCsv('orders')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#15151D] border border-white/10 hover:border-[#FFB020] text-xs font-semibold text-[#F5F2EA]"
            >
              <Download className="w-4 h-4 text-[#FFB020]" />
              Orders CSV
            </button>
            <button
              type="button"
              onClick={() => exportCsv('attendees')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#FFB020] text-[#0B0B0F] text-xs font-bold"
            >
              <Download className="w-4 h-4" />
              Attendees CSV
            </button>
          </div>
        </div>

        {loading ? (
          <div className="h-72 bg-[#15151D] rounded-[20px] animate-pulse" />
        ) : (
          <>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-[#15151D] border border-white/10 rounded-[20px] p-6">
                <h2 className="font-display text-lg font-bold uppercase text-[#F5F2EA] mb-4">
                  Monthly Bookings Trend
                </h2>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={monthly}>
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

              <div className="bg-[#15151D] border border-white/10 rounded-[20px] p-6">
                <h2 className="font-display text-lg font-bold uppercase text-[#F5F2EA] mb-4">
                  Tag-wise Bookings
                </h2>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={tagWise}>
                      <XAxis dataKey="tag_name" stroke="#9A97A3" fontSize={12} />
                      <YAxis stroke="#9A97A3" fontSize={12} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#0B0B0F',
                          borderColor: 'rgba(255,255,255,0.1)',
                          borderRadius: '12px',
                          color: '#F5F2EA',
                        }}
                      />
                      <Bar dataKey="total_bookings" fill="#FF5A5F" radius={[8, 8, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>

            {/* Ticket-Type Sales + Promo Usage */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-[#15151D] border border-white/10 rounded-[20px] p-6 space-y-3">
                <h2 className="font-display text-lg font-bold uppercase text-[#F5F2EA]">
                  Ticket-Type Sales
                </h2>
                <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
                  {ticketSales.map((t) => (
                    <div
                      key={t.ticket_type_id}
                      className="flex items-center justify-between p-3 rounded-2xl bg-[#0B0B0F] border border-white/10 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-bold text-[#F5F2EA] truncate">{t.ticket_name}</p>
                        <p className="text-[#9A97A3] truncate">{t.headline}</p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="font-mono font-bold text-[#FFB020]">
                          {formatMoney(t.revenue)}
                        </p>
                        <p className="text-[#9A97A3]">{t.sold_qty} sold</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-[#15151D] border border-white/10 rounded-[20px] p-6 space-y-3">
                <h2 className="font-display text-lg font-bold uppercase text-[#F5F2EA]">
                  Promo Code Usage
                </h2>
                <div className="space-y-2.5">
                  {promoUsage.map((p) => (
                    <div
                      key={p.promo_id}
                      className="flex items-center justify-between p-3 rounded-2xl bg-[#0B0B0F] border border-white/10 text-xs"
                    >
                      <div>
                        <p className="font-mono font-bold text-[#FFB020]">{p.code}</p>
                        <p className="text-[#9A97A3]">
                          {p.orders_count} order(s) • {p.times_used} total uses
                        </p>
                      </div>
                      <p className="font-mono font-bold text-[#2DD4BF]">
                        -{formatMoney(p.total_discount)}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Show Fill-Rate */}
            <div className="bg-[#15151D] border border-white/10 rounded-[20px] p-6 space-y-4">
              <h2 className="font-display text-lg font-bold uppercase text-[#F5F2EA]">
                Show-wise Capacity Utilisation
              </h2>
              <div className="space-y-3">
                {showNumbers.map((s) => (
                  <div
                    key={s.show_id}
                    className="p-4 rounded-2xl bg-[#0B0B0F] border border-white/10 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="font-display font-bold text-sm text-[#F5F2EA]">
                          {s.headline}
                        </p>
                        <p className="text-xs text-[#9A97A3]">{s.tag_name}</p>
                      </div>
                      <StatusPill status={s.show_status} />
                    </div>
                    <SeatMeter freeSeats={s.free_seats} seatLimit={s.seat_limit} />
                  </div>
                ))}
              </div>
            </div>

            {/* Check-in Summary */}
            <div className="bg-[#15151D] border border-white/10 rounded-[20px] p-6 space-y-4">
              <h2 className="font-display text-lg font-bold uppercase text-[#F5F2EA]">
                Check-in Turnout
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {checkin.map((c) => (
                  <div
                    key={c.show_id}
                    className="p-4 rounded-2xl bg-[#0B0B0F] border border-white/10 space-y-2"
                  >
                    <p className="font-display font-bold text-sm text-[#F5F2EA] truncate">
                      {c.headline}
                    </p>
                    <div className="flex items-center justify-between text-xs text-[#9A97A3]">
                      <span>In: {c.in_count}</span>
                      <span>Out: {c.out_count}</span>
                      <span className="font-mono text-[#FFB020] font-bold">{c.turnout_pct}%</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}
      </div>
    </AppShell>
  );
}
