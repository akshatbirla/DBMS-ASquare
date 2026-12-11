import { Download, UserPlus } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { useDebounce } from '../../hooks/useDebounce';
import { bookingService } from '../../services/bookingService';
import { insightService } from '../../services/insightService';
import { showService } from '../../services/showService';
import AppShell from '../../shell/AppShell';
import BreadcrumbTrail from '../../shell/BreadcrumbTrail';
import { triggerCsvBlobDownload } from '../../utils/csvDownload';
import { formatDateTime } from '../../utils/formatDay';
import BottomSheet from '../../widgets/BottomSheet';
import ConfirmSheet from '../../widgets/ConfirmSheet';
import EmptyArena from '../../widgets/EmptyArena';
import Pagination from '../../widgets/Pagination';
import SearchPill from '../../widgets/SearchPill';
import StatusPill from '../../widgets/StatusPill';

export default function BookingManager() {
  const [bookings, setBookings] = useState([]);
  const [shows, setShows] = useState([]);
  const [pageInfo, setPageInfo] = useState(null);
  const [q, setQ] = useState('');
  const [showId, setShowId] = useState('');
  const [state, setState] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [manualOpen, setManualOpen] = useState(false);
  const [manualForm, setManualForm] = useState({ show_id: '', display_name: '', email: '' });
  const [busy, setBusy] = useState(false);

  const debouncedQ = useDebounce(q, 300);

  useEffect(() => {
    showService
      .listShows({ scope: 'control', limit: 50 })
      .then((res) => {
        const list = res.items || [];
        setShows(list);
        if (list.length > 0) setManualForm((p) => ({ ...p, show_id: list[0].id }));
      })
      .catch(() => {});
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await bookingService.listAllBookings({
        q: debouncedQ || undefined,
        showId: showId || undefined,
        state: state || undefined,
        page,
        limit: 12,
      });
      setBookings(res.items || []);
      setPageInfo(res.pageInfo);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [debouncedQ, showId, state, page]);

  useEffect(() => {
    load();
  }, [load]);

  const handleCancel = async () => {
    if (!cancelTarget) return;
    setBusy(true);
    try {
      await bookingService.cancelPass(cancelTarget.booking_id);
      toast.success('Booking cancelled');
      setCancelTarget(null);
      await load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleManualAdd = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await bookingService.addManualAttendee(manualForm);
      toast.success(`Added attendee with pass ${res.booking.pass_code}`);
      setManualOpen(false);
      setManualForm((p) => ({ ...p, display_name: '', email: '' }));
      await load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleExport = async () => {
    try {
      const blob = await insightService.downloadCsv('bookings');
      triggerCsvBlobDownload(blob, 'festora-bookings.csv');
      toast.success('Bookings CSV downloaded');
    } catch (err) {
      toast.error(err.message);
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
                { label: 'Bookings' },
              ]}
            />
            <h1 className="font-display text-3xl sm:text-4xl font-extrabold uppercase text-[#F5F2EA]">
              Booking Manager
            </h1>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setManualOpen(true)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#15151D] border border-white/10 hover:border-[#FFB020] text-[#F5F2EA] text-xs font-bold min-h-[44px]"
            >
              <UserPlus className="w-4 h-4 text-[#FFB020]" />
              Add Attendee
            </button>
            <button
              type="button"
              onClick={handleExport}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#FFB020] text-[#0B0B0F] text-xs font-bold min-h-[44px]"
            >
              <Download className="w-4 h-4" />
              Export CSV
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-5">
            <SearchPill
              value={q}
              onChange={(v) => {
                setQ(v);
                setPage(1);
              }}
              placeholder="Search guest, email, pass code..."
            />
          </div>
          <div className="md:col-span-4">
            <select
              value={showId}
              onChange={(e) => {
                setShowId(e.target.value);
                setPage(1);
              }}
              className="w-full bg-[#15151D] border border-white/10 rounded-full px-4 py-2.5 text-sm text-[#F5F2EA]"
            >
              <option value="">All Shows</option>
              {shows.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.headline}
                </option>
              ))}
            </select>
          </div>
          <div className="md:col-span-3">
            <select
              value={state}
              onChange={(e) => {
                setState(e.target.value);
                setPage(1);
              }}
              className="w-full bg-[#15151D] border border-white/10 rounded-full px-4 py-2.5 text-sm text-[#F5F2EA]"
            >
              <option value="">All States</option>
              <option value="booked">Booked</option>
              <option value="checked_in">Checked In</option>
              <option value="no_show">No Show</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>
        </div>

        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-20 bg-[#15151D] rounded-[20px] animate-pulse" />
            ))}
          </div>
        ) : bookings.length === 0 ? (
          <EmptyArena title="No bookings found" subtitle="Adjust your filters." />
        ) : (
          <>
            <div className="space-y-3">
              {bookings.map((b) => (
                <div
                  key={b.booking_id}
                  className="bg-[#15151D] border border-white/10 rounded-[20px] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs px-2.5 py-0.5 rounded-full bg-[#0B0B0F] border border-[#FFB020]/40 text-[#FFB020] font-bold">
                        {b.pass_code}
                      </span>
                      <StatusPill status={b.booking_state} />
                      {b.ticket_name && (
                        <span className="text-xs text-[#9A97A3]">{b.ticket_name}</span>
                      )}
                    </div>
                    <p className="font-display font-bold text-[#F5F2EA] mt-1.5">
                      {b.display_name} — {b.headline}
                    </p>
                    <p className="text-xs text-[#9A97A3]">
                      {b.email} • Booked {formatDateTime(b.booked_on)}
                    </p>
                  </div>
                  {b.booking_state === 'booked' && (
                    <button
                      type="button"
                      onClick={() => setCancelTarget(b)}
                      className="px-4 py-2 rounded-full border border-red-500/40 text-red-400 hover:bg-red-500/10 text-xs font-semibold shrink-0"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              ))}
            </div>
            <Pagination pageInfo={pageInfo} onPageChange={setPage} />
          </>
        )}
      </div>

      <BottomSheet
        open={manualOpen}
        onClose={() => setManualOpen(false)}
        title="Add Manual Attendee"
        subtitle="Creates a guest member if new and issues an instant pass."
      >
        <form onSubmit={handleManualAdd} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#9A97A3] mb-1.5">Show *</label>
            <select
              value={manualForm.show_id}
              onChange={(e) => setManualForm({ ...manualForm, show_id: e.target.value })}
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

      <ConfirmSheet
        open={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        onConfirm={handleCancel}
        loading={busy}
        title="Cancel this booking?"
        message={`Cancel pass ${cancelTarget?.pass_code} for ${cancelTarget?.display_name}?`}
        confirmLabel="Cancel Booking"
      />
    </AppShell>
  );
}
