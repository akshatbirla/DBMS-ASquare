import { BarChart3, CheckSquare, Edit3, Trash2, UserPlus } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { authService } from '../../services/authService';
import { bookingService } from '../../services/bookingService';
import { showService } from '../../services/showService';
import AppShell from '../../shell/AppShell';
import BreadcrumbTrail from '../../shell/BreadcrumbTrail';
import { formatGateTime, formatRupees, formatShowDay } from '../../utils/formatDay';
import SeatMeter from '../../widgets/SeatMeter';
import StatusPill from '../../widgets/StatusPill';

export default function ShowDetail() {
  const { id } = useParams();
  const [show, setShow] = useState(null);
  const [crewOptions, setCrewOptions] = useState([]);
  const [selectedCrew, setSelectedCrew] = useState('');
  const [guests, setGuests] = useState([]);
  const [checkinSummary, setCheckinSummary] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [showRes, crewRes, guestRes, checkinRes] = await Promise.all([
        showService.getShow(id),
        authService.listMembers({ role: 'crew', limit: 50 }),
        bookingService.getShowGuests(id),
        bookingService.getCheckinList(id),
      ]);
      setShow(showRes);
      setCrewOptions(crewRes.items || []);
      setGuests(guestRes || []);
      setCheckinSummary(checkinRes.summary);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleAssignCrew = async () => {
    if (!selectedCrew) return;
    try {
      await showService.assignCrew(id, selectedCrew);
      toast.success('Crew Lead assigned');
      setSelectedCrew('');
      await loadAll();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleRemoveCrew = async (crewId) => {
    try {
      await showService.removeCrew(id, crewId);
      toast.success('Crew Lead removed');
      await loadAll();
    } catch (err) {
      toast.error(err.message);
    }
  };

  if (loading) {
    return (
      <AppShell>
        <div className="h-72 bg-[#171724] rounded-[20px] animate-pulse" />
      </AppShell>
    );
  }

  if (!show) return null;

  return (
    <AppShell>
      <div className="space-y-6">
        <BreadcrumbTrail
          items={[
            { label: 'Overview', to: '/control/overview' },
            { label: 'Shows', to: '/control/shows' },
            { label: show.headline },
          ]}
        />

        <div className="bg-[#171724] border border-[#2A2A40] rounded-[20px] p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <StatusPill status={show.show_status} />
                <span className="px-3 py-1 rounded-full bg-[#1F1F30] border border-[#2A2A40] text-xs text-[#9A9AB0]">
                  {show.tag_name}
                </span>
                <span className="text-xs font-bold text-[#FFB020]">
                  {formatRupees(show.ticket_price)}
                </span>
              </div>
              <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-[#F5F2EA]">
                {show.headline}
              </h1>
              <p className="text-sm text-[#9A9AB0]">
                {formatShowDay(show.show_day)} • {formatGateTime(show.gates_open)} –{' '}
                {formatGateTime(show.gates_close)} • {show.place}
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <Link
                to={`/control/shows/${id}/edit`}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#1F1F30] border border-[#2A2A40] hover:border-[#FFB020] text-xs font-semibold text-[#F5F2EA] min-h-[42px]"
              >
                <Edit3 className="w-3.5 h-3.5 text-[#FFB020]" />
                Edit
              </Link>
              <Link
                to={`/control/checkin?showId=${id}`}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#FFB020] text-[#0B0B14] text-xs font-bold min-h-[42px]"
              >
                <CheckSquare className="w-3.5 h-3.5" />
                Check-in
              </Link>
              <Link
                to="/control/insights"
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#1F1F30] border border-[#2A2A40] hover:border-[#FFB020] text-xs font-semibold text-[#F5F2EA] min-h-[42px]"
              >
                <BarChart3 className="w-3.5 h-3.5 text-[#FFB020]" />
                Insights
              </Link>
            </div>
          </div>

          <p className="text-sm text-[#9A9AB0] leading-relaxed">{show.details}</p>

          <SeatMeter freeSeats={show.free_seats} seatLimit={show.seat_limit} />

          {checkinSummary && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
              <div className="bg-[#0B0B14] border border-[#2A2A40] rounded-2xl p-4">
                <p className="text-xs text-[#9A9AB0]">Total Bookings</p>
                <p className="font-display text-2xl font-bold text-[#F5F2EA]">
                  {checkinSummary.total_bookings}
                </p>
              </div>
              <div className="bg-[#0B0B14] border border-[#2A2A40] rounded-2xl p-4">
                <p className="text-xs text-[#9A9AB0]">Checked In</p>
                <p className="font-display text-2xl font-bold text-[#34D399]">
                  {checkinSummary.in_count}
                </p>
              </div>
              <div className="bg-[#0B0B14] border border-[#2A2A40] rounded-2xl p-4">
                <p className="text-xs text-[#9A9AB0]">Marked Out</p>
                <p className="font-display text-2xl font-bold text-[#F87171]">
                  {checkinSummary.out_count}
                </p>
              </div>
              <div className="bg-[#0B0B14] border border-[#2A2A40] rounded-2xl p-4">
                <p className="text-xs text-[#9A9AB0]">Turnout %</p>
                <p className="font-display text-2xl font-bold text-[#FFB020]">
                  {checkinSummary.turnout_pct}%
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Crew Assignment Panel */}
        <div className="bg-[#171724] border border-[#2A2A40] rounded-[20px] p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-[#F5F2EA]">Assigned Crew Leads</h2>
          <div className="flex flex-col sm:flex-row gap-3">
            <select
              value={selectedCrew}
              onChange={(e) => setSelectedCrew(e.target.value)}
              className="flex-1 bg-[#0B0B14] border border-[#2A2A40] rounded-full px-4 py-2.5 text-sm text-[#F5F2EA] focus:outline-none"
            >
              <option value="">Select a Crew Lead to assign...</option>
              {crewOptions.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.display_name} ({c.email})
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={handleAssignCrew}
              disabled={!selectedCrew}
              className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-full bg-[#FFB020] text-[#0B0B14] text-xs font-bold min-h-[44px] disabled:opacity-40"
            >
              <UserPlus className="w-4 h-4" />
              Assign Crew
            </button>
          </div>

          {show.crew?.length === 0 ? (
            <p className="text-xs text-[#9A9AB0]">No crew leads assigned to this show yet.</p>
          ) : (
            <div className="flex flex-wrap gap-2.5">
              {show.crew.map((c) => (
                <div
                  key={c.id}
                  className="inline-flex items-center gap-2.5 px-4 py-2 rounded-full bg-[#0B0B14] border border-[#2A2A40] text-xs"
                >
                  <span className="font-semibold text-[#F5F2EA]">{c.display_name}</span>
                  <button
                    type="button"
                    onClick={() => handleRemoveCrew(c.id)}
                    aria-label={`Remove ${c.display_name}`}
                    className="text-[#F87171] hover:text-red-400"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Guest Roster */}
        <div className="bg-[#171724] border border-[#2A2A40] rounded-[20px] p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-[#F5F2EA]">
            Guest List ({guests.length})
          </h2>
          {guests.length === 0 ? (
            <p className="text-sm text-[#9A9AB0]">No bookings for this show yet.</p>
          ) : (
            <div className="space-y-2.5">
              {guests.map((g) => (
                <div
                  key={g.booking_id}
                  className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-2xl bg-[#0B0B14] border border-[#2A2A40]"
                >
                  <div>
                    <p className="text-sm font-semibold text-[#F5F2EA]">{g.display_name}</p>
                    <p className="text-xs text-[#9A9AB0]">
                      {g.email} • {g.stream || '—'}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-xs text-[#FFB020]">{g.pass_code}</span>
                    <StatusPill status={g.booking_state} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}
