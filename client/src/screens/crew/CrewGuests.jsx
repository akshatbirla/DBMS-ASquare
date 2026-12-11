import { Download, UserPlus } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { useDebounce } from '../../hooks/useDebounce';
import { bookingService } from '../../services/bookingService';
import { showService } from '../../services/showService';
import AppShell from '../../shell/AppShell';
import BreadcrumbTrail from '../../shell/BreadcrumbTrail';
import { exportRowsAsCsv } from '../../utils/csvDownload';
import BottomSheet from '../../widgets/BottomSheet';
import EmptyArena from '../../widgets/EmptyArena';
import SearchPill from '../../widgets/SearchPill';
import StatusPill from '../../widgets/StatusPill';

export default function CrewGuests() {
  const { id: paramId } = useParams();
  const [shows, setShows] = useState([]);
  const [selectedShowId, setSelectedShowId] = useState(paramId || '');
  const [guests, setGuests] = useState([]);
  const [q, setQ] = useState('');
  const [loading, setLoading] = useState(true);
  const [manualOpen, setManualOpen] = useState(false);
  const [manualForm, setManualForm] = useState({ display_name: '', email: '' });
  const [busy, setBusy] = useState(false);

  const debouncedQ = useDebounce(q, 250);

  useEffect(() => {
    showService
      .listShows({ scope: 'crew', limit: 50 })
      .then((res) => {
        const list = res.items || [];
        setShows(list);
        if (!paramId && list.length > 0) setSelectedShowId(list[0].id);
      })
      .catch(() => {});
  }, [paramId]);

  const loadGuests = useCallback(async () => {
    if (!selectedShowId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const res = await bookingService.getShowGuests(selectedShowId, debouncedQ);
      setGuests(res || []);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [selectedShowId, debouncedQ]);

  useEffect(() => {
    loadGuests();
  }, [loadGuests]);

  const handleManualAdd = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await bookingService.addManualAttendee({
        show_id: selectedShowId,
        ...manualForm,
      });
      toast.success(`Issued pass ${res.booking.pass_code}`);
      setManualOpen(false);
      setManualForm({ display_name: '', email: '' });
      await loadGuests();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleExport = () => {
    exportRowsAsCsv(
      [
        { key: 'pass_code', label: 'Pass Code' },
        { key: 'display_name', label: 'Guest Name' },
        { key: 'email', label: 'Email' },
        { key: 'ticket_name', label: 'Ticket Tier' },
        { key: 'booking_state', label: 'Booking State' },
        { key: 'checkin_state', label: 'Check-in' },
      ],
      guests,
      `festora-crew-guests-${selectedShowId.slice(0, 8)}.csv`
    );
  };

  return (
    <AppShell>
      <div className="space-y-6">
        <BreadcrumbTrail
          items={[
            { label: 'Overview', to: '/crew/overview' },
            { label: 'Guests' },
          ]}
        />

        <div className="flex flex-wrap items-center justify-between gap-4">
          <h1 className="font-display text-3xl font-extrabold uppercase text-[#F5F2EA]">
            Guest Roster ({guests.length})
          </h1>
          <div className="flex flex-wrap gap-2">
            {selectedShowId && (
              <button
                type="button"
                onClick={() => setManualOpen(true)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#15151D] border border-white/10 hover:border-[#FFB020] text-[#F5F2EA] text-xs font-bold"
              >
                <UserPlus className="w-4 h-4 text-[#FFB020]" />
                Add Attendee
              </button>
            )}
            <button
              type="button"
              onClick={handleExport}
              disabled={guests.length === 0}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#FFB020] text-[#0B0B0F] text-xs font-bold disabled:opacity-40"
            >
              <Download className="w-4 h-4" />
              Export CSV
            </button>
          </div>
        </div>

        {!paramId && shows.length > 0 && (
          <select
            value={selectedShowId}
            onChange={(e) => setSelectedShowId(e.target.value)}
            className="bg-[#15151D] border border-white/10 rounded-full px-4 py-2.5 text-sm text-[#F5F2EA]"
          >
            {shows.map((s) => (
              <option key={s.id} value={s.id}>
                {s.headline}
              </option>
            ))}
          </select>
        )}

        <SearchPill value={q} onChange={setQ} placeholder="Search guest name, email, pass code..." />

        {loading ? (
          <div className="h-40 bg-[#15151D] rounded-[20px] animate-pulse" />
        ) : guests.length === 0 ? (
          <EmptyArena title="No guests found" subtitle="No bookings match your search yet." />
        ) : (
          <div className="space-y-3">
            {guests.map((g) => (
              <div
                key={g.booking_id}
                className="bg-[#15151D] border border-white/10 rounded-[20px] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div>
                  <p className="font-display font-bold text-[#F5F2EA]">{g.display_name}</p>
                  <p className="text-xs text-[#9A97A3]">
                    {g.email} {g.ticket_name ? `• ${g.ticket_name}` : ''}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-mono text-xs px-3 py-1 rounded-full bg-[#0B0B0F] border border-white/10 text-[#FFB020]">
                    {g.pass_code}
                  </span>
                  <StatusPill status={g.booking_state} />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <BottomSheet
        open={manualOpen}
        onClose={() => setManualOpen(false)}
        title="Add Attendee"
        subtitle="Manually register a guest for this show."
      >
        <form onSubmit={handleManualAdd} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#9A97A3] mb-1.5">
              Guest Name *
            </label>
            <input
              type="text"
              value={manualForm.display_name}
              onChange={(e) => setManualForm({ ...manualForm, display_name: e.target.value })}
              className="w-full bg-[#0B0B0F] border border-white/10 rounded-full px-4 py-3 text-sm text-[#F5F2EA]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#9A97A3] mb-1.5">Email *</label>
            <input
              type="email"
              value={manualForm.email}
              onChange={(e) => setManualForm({ ...manualForm, email: e.target.value })}
              className="w-full bg-[#0B0B0F] border border-white/10 rounded-full px-4 py-3 text-sm text-[#F5F2EA]"
            />
          </div>
          <button
            type="submit"
            disabled={busy}
            className="w-full py-3.5 rounded-full bg-[#FFB020] text-[#0B0B0F] font-bold text-sm"
          >
            {busy ? 'Issuing Pass...' : 'Issue Pass'}
          </button>
        </form>
      </BottomSheet>
    </AppShell>
  );
}
