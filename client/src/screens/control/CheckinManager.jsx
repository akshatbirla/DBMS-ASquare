import { CheckCircle2, QrCode, XCircle } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { bookingService } from '../../services/bookingService';
import { showService } from '../../services/showService';
import AppShell from '../../shell/AppShell';
import BreadcrumbTrail from '../../shell/BreadcrumbTrail';
import EmptyArena from '../../widgets/EmptyArena';

export default function CheckinManager() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [shows, setShows] = useState([]);
  const [selectedShowId, setSelectedShowId] = useState(searchParams.get('showId') || '');
  const [guests, setGuests] = useState([]);
  const [summary, setSummary] = useState(null);
  const [scanCode, setScanCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [busyId, setBusyId] = useState(null);

  useEffect(() => {
    showService
      .listShows({ scope: 'control', limit: 50 })
      .then((res) => {
        const list = res.items || [];
        setShows(list);
        if (!selectedShowId && list.length > 0) setSelectedShowId(list[0].id);
      })
      .catch((err) => toast.error(err.message));
  }, []);

  const loadGuests = useCallback(async (id) => {
    if (!id) return;
    setLoading(true);
    try {
      const res = await bookingService.getCheckinList(id);
      setGuests(res.guests || []);
      setSummary(res.summary);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (selectedShowId) loadGuests(selectedShowId);
  }, [selectedShowId, loadGuests]);

  const handleScanSubmit = async (e) => {
    e.preventDefault();
    if (!scanCode.trim() || !selectedShowId) return;
    try {
      const res = await bookingService.checkinByCode(scanCode.trim(), selectedShowId);
      if (res.alreadyCheckedIn) {
        toast.info(`Already checked in: ${res.display_name} (${res.pass_code})`);
      } else {
        toast.success(`Checked IN: ${res.display_name} (${res.pass_code})`);
      }
      setScanCode('');
      await loadGuests(selectedShowId);
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleMark = async (bookingId, state) => {
    setBusyId(bookingId);
    try {
      await bookingService.markCheckin(bookingId, state);
      toast.success(`Saved check-in: ${state.toUpperCase()}`);
      await loadGuests(selectedShowId);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <AppShell>
      <div className="space-y-6">
        <div>
          <BreadcrumbTrail
            items={[
              { label: 'Overview', to: '/control/overview' },
              { label: 'Check-in' },
            ]}
          />
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold uppercase text-[#F5F2EA]">
            Gate Check-in
          </h1>
        </div>

        {/* Show Picker */}
        <div className="flex gap-3 overflow-x-auto pb-2">
          {shows.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => {
                setSelectedShowId(s.id);
                setSearchParams({ showId: s.id });
              }}
              className={`px-4 py-3 rounded-2xl border text-left shrink-0 transition-colors min-w-[200px] ${
                selectedShowId === s.id
                  ? 'bg-[#1D1D28] border-[#FFB020] text-[#F5F2EA]'
                  : 'bg-[#15151D] border-white/10 text-[#9A97A3] hover:border-[#FFB020]/50'
              }`}
            >
              <p className="font-display font-bold text-sm truncate">{s.headline}</p>
              <p className="text-[11px] mt-1">{s.live_bookings ?? 0} passes</p>
            </button>
          ))}
        </div>

        {/* Scanner-style pass_code input */}
        <form
          onSubmit={handleScanSubmit}
          className="bg-[#15151D] border border-white/10 rounded-[20px] p-4 flex flex-col sm:flex-row gap-3"
        >
          <div className="relative flex-1">
            <QrCode className="w-4 h-4 text-[#FFB020] absolute left-4 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={scanCode}
              onChange={(e) => setScanCode(e.target.value.toUpperCase())}
              placeholder="Enter or scan pass code (e.g. FST-4K7Q9X)..."
              className="w-full bg-[#0B0B0F] border border-white/10 focus:border-[#FFB020] rounded-full pl-11 pr-4 py-3 text-sm font-mono uppercase text-[#F5F2EA] focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="px-6 py-3 rounded-full bg-[#FFB020] hover:bg-[#E69E00] text-[#0B0B0F] font-bold text-xs min-h-[46px]"
          >
            Check In Code
          </button>
        </form>

        {summary && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-[#15151D] border border-white/10 rounded-2xl p-4">
              <p className="text-xs text-[#9A97A3]">Total Passes</p>
              <p className="font-display text-2xl font-bold text-[#F5F2EA]">
                {summary.total_bookings}
              </p>
            </div>
            <div className="bg-[#15151D] border border-white/10 rounded-2xl p-4">
              <p className="text-xs text-[#9A97A3]">Checked IN</p>
              <p className="font-display text-2xl font-bold text-[#2DD4BF]">{summary.in_count}</p>
            </div>
            <div className="bg-[#15151D] border border-white/10 rounded-2xl p-4">
              <p className="text-xs text-[#9A97A3]">Marked OUT</p>
              <p className="font-display text-2xl font-bold text-[#FF5A5F]">{summary.out_count}</p>
            </div>
            <div className="bg-[#15151D] border border-white/10 rounded-2xl p-4">
              <p className="text-xs text-[#9A97A3]">Turnout %</p>
              <p className="font-display text-2xl font-bold text-[#FFB020]">
                {summary.turnout_pct}%
              </p>
            </div>
          </div>
        )}

        {loading ? (
          <div className="h-44 bg-[#15151D] rounded-[20px] animate-pulse" />
        ) : guests.length === 0 ? (
          <EmptyArena title="No active passes for this show" subtitle="Pick another show above." />
        ) : (
          <div className="space-y-3">
            {guests.map((g) => (
              <div
                key={g.booking_id}
                className="bg-[#15151D] border border-white/10 rounded-[20px] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div>
                  <p className="font-display font-bold text-[#F5F2EA]">{g.display_name}</p>
                  <p className="text-xs text-[#9A97A3]">
                    <span className="font-mono text-[#FFB020]">{g.pass_code}</span>
                    {g.ticket_name ? ` • ${g.ticket_name}` : ''} • {g.email}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={busyId === g.booking_id}
                    onClick={() => handleMark(g.booking_id, 'in')}
                    className={`inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full text-xs font-bold min-h-[44px] border transition-colors ${
                      g.checkin_state === 'in'
                        ? 'bg-[#2DD4BF] text-[#0B0B0F] border-[#2DD4BF]'
                        : 'bg-[#0B0B0F] text-[#F5F2EA] border-white/10 hover:border-[#2DD4BF]'
                    }`}
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    IN
                  </button>
                  <button
                    type="button"
                    disabled={busyId === g.booking_id}
                    onClick={() => handleMark(g.booking_id, 'out')}
                    className={`inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full text-xs font-bold min-h-[44px] border transition-colors ${
                      g.checkin_state === 'out'
                        ? 'bg-[#FF5A5F] text-[#0B0B0F] border-[#FF5A5F]'
                        : 'bg-[#0B0B0F] text-[#F5F2EA] border-white/10 hover:border-[#FF5A5F]'
                    }`}
                  >
                    <XCircle className="w-4 h-4" />
                    OUT
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
