import { CalendarDays, CheckSquare, Ticket, Users } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { useSession } from '../../hooks/useSession';
import { insightService } from '../../services/insightService';
import AppShell from '../../shell/AppShell';
import BreadcrumbTrail from '../../shell/BreadcrumbTrail';
import { formatDateTime, formatShowDay } from '../../utils/formatDay';
import BentoStat from '../../widgets/BentoStat';
import EmptyArena from '../../widgets/EmptyArena';
import StatusPill from '../../widgets/StatusPill';

export default function CrewOverview() {
  const { member } = useSession();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    insightService
      .getCrewOverview()
      .then(setData)
      .catch((err) => toast.error(err.message))
      .finally(() => setLoading(false));
  }, []);

  const nextShow = data?.assignedShows?.[0] || null;

  return (
    <AppShell>
      <div className="space-y-8">
        <div>
          <BreadcrumbTrail items={[{ label: 'Crew Overview' }]} />
          <p className="text-xs uppercase tracking-widest text-[#FFB020] font-semibold">
            Crew Lead Deck
          </p>
          <h1 className="font-display text-3xl sm:text-5xl font-extrabold text-[#F5F2EA] mt-1">
            Stage Ready, {member?.display_name?.split(' ')[0]}
          </h1>
        </div>

        {loading ? (
          <div className="h-64 bg-[#171724] border border-[#2A2A40] rounded-[20px] animate-pulse" />
        ) : !data || data.assignedCount === 0 ? (
          <EmptyArena
            title="No shows assigned to you yet"
            subtitle="Control Room will assign you to upcoming shows from the show detail panel."
          />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-8 space-y-5">
              {nextShow && (
                <div className="bg-[#1F1F30] border border-[#FFB020]/40 rounded-[20px] p-6 sm:p-7 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5">
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xs uppercase tracking-wider text-[#FFB020] font-bold">
                        Next Assigned Show
                      </span>
                      <StatusPill status={nextShow.show_status} />
                    </div>
                    <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#F5F2EA]">
                      {nextShow.headline}
                    </h2>
                    <p className="text-sm text-[#9A9AB0]">
                      {formatShowDay(nextShow.show_day)} • {nextShow.place}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => navigate(`/crew/shows/${nextShow.show_id}/checkin`)}
                      className="px-5 py-3 rounded-full bg-[#FFB020] hover:bg-[#E69E00] text-[#0B0B14] text-xs font-bold inline-flex items-center gap-2 min-h-[44px]"
                    >
                      <CheckSquare className="w-4 h-4" />
                      Gate Check-in
                    </button>
                    <Link
                      to={`/crew/shows/${nextShow.show_id}`}
                      className="px-5 py-3 rounded-full bg-[#171724] border border-[#2A2A40] text-xs font-semibold text-[#F5F2EA] min-h-[44px] inline-flex items-center"
                    >
                      Open Show
                    </Link>
                  </div>
                </div>
              )}

              <div className="bg-[#171724] border border-[#2A2A40] rounded-[20px] p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-display text-lg font-bold text-[#F5F2EA]">
                    Recent Bookings on My Shows
                  </h3>
                  <Link to="/crew/shows" className="text-xs font-semibold text-[#FFB020] hover:underline">
                    All My Shows
                  </Link>
                </div>
                {data.recentBookings.length === 0 ? (
                  <p className="text-sm text-[#9A9AB0]">No bookings recorded yet.</p>
                ) : (
                  <div className="space-y-2.5">
                    {data.recentBookings.map((b) => (
                      <div
                        key={b.booking_id}
                        className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-2xl bg-[#0B0B14] border border-[#2A2A40]"
                      >
                        <div>
                          <p className="text-sm font-semibold text-[#F5F2EA]">{b.display_name}</p>
                          <p className="text-xs text-[#9A9AB0]">
                            {b.headline} • <span className="font-mono text-[#FFB020]">{b.pass_code}</span>
                          </p>
                        </div>
                        <div className="flex items-center gap-3">
                          <StatusPill status={b.booking_state} />
                          <span className="text-[11px] text-[#9A9AB0]">
                            {formatDateTime(b.booked_on)}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="lg:col-span-4 space-y-5">
              <BentoStat
                label="Assigned Shows"
                value={data.assignedCount}
                hint="Shows you lead on ground"
                icon={CalendarDays}
              />
              <BentoStat
                label="Live Bookings"
                value={data.totalBookings}
                hint={`Across ${data.totalCapacity} total seats`}
                icon={Ticket}
              />
              <Link
                to="/crew/shows"
                className="block bg-[#171724] border border-[#2A2A40] hover:border-[#FFB020] rounded-[20px] p-6 transition-colors"
              >
                <Users className="w-6 h-6 text-[#FFB020] mb-3" />
                <p className="font-display font-bold text-[#F5F2EA]">Manage My Shows</p>
                <p className="text-xs text-[#9A9AB0] mt-1">
                  View guest lists, export CSV, and run gate check-in
                </p>
              </Link>
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
