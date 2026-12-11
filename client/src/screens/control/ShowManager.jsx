import { Copy, Edit3, PlusCircle, SlidersHorizontal, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { useDebounce } from '../../hooks/useDebounce';
import { showService } from '../../services/showService';
import AppShell from '../../shell/AppShell';
import BreadcrumbTrail from '../../shell/BreadcrumbTrail';
import ConfirmSheet from '../../widgets/ConfirmSheet';
import EmptyArena from '../../widgets/EmptyArena';
import Pagination from '../../widgets/Pagination';
import SearchPill from '../../widgets/SearchPill';
import ShowRow from '../../widgets/ShowRow';
import SlideOver from '../../widgets/SlideOver';
import StatusPill from '../../widgets/StatusPill';

export default function ShowManager() {
  const [shows, setShows] = useState([]);
  const [tags, setTags] = useState([]);
  const [pageInfo, setPageInfo] = useState(null);
  const [q, setQ] = useState('');
  const [tag, setTag] = useState('');
  const [status, setStatus] = useState('');
  const [sort, setSort] = useState('day_asc');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  const [statusTarget, setStatusTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [callOffTarget, setCallOffTarget] = useState(null);
  const [busy, setBusy] = useState(false);

  const debouncedQ = useDebounce(q, 300);
  const navigate = useNavigate();

  useEffect(() => {
    showService.listTags().then((res) => setTags(res || [])).catch(() => {});
  }, []);

  const loadShows = useCallback(async () => {
    setLoading(true);
    try {
      const res = await showService.listShows({
        scope: 'control',
        q: debouncedQ || undefined,
        tag: tag || undefined,
        status: status || undefined,
        sort,
        page,
        limit: 12,
      });
      setShows(res.items || []);
      setPageInfo(res.pageInfo);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [debouncedQ, tag, status, sort, page]);

  useEffect(() => {
    loadShows();
  }, [loadShows]);

  const handleDuplicate = async (show) => {
    try {
      await showService.duplicateShow(show.id);
      toast.success(`Duplicated "${show.headline}" as Idea (+7 days)`);
      await loadShows();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleTransition = async (action) => {
    if (!statusTarget) return;
    setBusy(true);
    try {
      await showService.transition(statusTarget.id, action);
      toast.success('Show status updated');
      setStatusTarget(null);
      await loadShows();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleCallOff = async () => {
    if (!callOffTarget) return;
    setBusy(true);
    try {
      await showService.transition(callOffTarget.id, 'call-off');
      toast.success('Show marked Called Off');
      setCallOffTarget(null);
      setStatusTarget(null);
      await loadShows();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setBusy(true);
    try {
      const res = await showService.deleteShow(deleteTarget.id);
      if (res.mode === 'called_off') toast.info(res.note);
      else toast.success('Show deleted');
      setDeleteTarget(null);
      await loadShows();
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
                { label: 'Shows' },
              ]}
            />
            <h1 className="font-display text-3xl sm:text-4xl font-extrabold uppercase text-[#F5F2EA]">
              Show Manager
            </h1>
          </div>
          <Link
            to="/control/shows/new"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#FFB020] hover:bg-[#E69E00] text-[#0B0B0F] font-bold text-sm min-h-[48px]"
          >
            <PlusCircle className="w-4 h-4" />
            New Show
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-5">
            <SearchPill
              value={q}
              onChange={(v) => {
                setQ(v);
                setPage(1);
              }}
            />
          </div>
          <div className="md:col-span-3">
            <select
              value={tag}
              onChange={(e) => {
                setTag(e.target.value);
                setPage(1);
              }}
              className="w-full bg-[#15151D] border border-white/10 rounded-full px-4 py-2.5 text-sm text-[#F5F2EA]"
            >
              <option value="">All Tags</option>
              {tags.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.tag_name}
                </option>
              ))}
            </select>
          </div>
          <div className="md:col-span-2">
            <select
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                setPage(1);
              }}
              className="w-full bg-[#15151D] border border-white/10 rounded-full px-4 py-2.5 text-sm text-[#F5F2EA]"
            >
              <option value="">All Statuses</option>
              <option value="idea">Idea</option>
              <option value="live">Live</option>
              <option value="booking_open">Booking Open</option>
              <option value="booking_closed">Booking Closed</option>
              <option value="happening">Happening</option>
              <option value="wrapped">Wrapped</option>
              <option value="called_off">Called Off</option>
            </select>
          </div>
          <div className="md:col-span-2">
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="w-full bg-[#15151D] border border-white/10 rounded-full px-4 py-2.5 text-sm text-[#F5F2EA]"
            >
              <option value="day_asc">Soonest</option>
              <option value="day_desc">Latest</option>
              <option value="headline">A – Z</option>
            </select>
          </div>
        </div>

        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-24 bg-[#15151D] rounded-[20px] animate-pulse" />
            ))}
          </div>
        ) : shows.length === 0 ? (
          <EmptyArena
            title="No shows found"
            subtitle="Create a new show using the 3-step wizard."
            actionLabel="Create Show"
            onAction={() => navigate('/control/shows/new')}
          />
        ) : (
          <>
            <div className="space-y-3.5">
              {shows.map((s) => (
                <ShowRow
                  key={s.id}
                  show={s}
                  onOpen={() => navigate(`/control/shows/${s.id}`)}
                  actions={
                    <>
                      <Link
                        to={`/control/shows/${s.id}`}
                        className="px-4 py-2 rounded-full bg-[#1D1D28] border border-white/10 hover:border-[#FFB020] text-xs font-semibold text-[#F5F2EA]"
                      >
                        Open
                      </Link>
                      <Link
                        to={`/control/shows/${s.id}/edit`}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#1D1D28] border border-white/10 hover:border-[#FFB020] text-xs font-semibold text-[#F5F2EA]"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        Edit
                      </Link>
                      <button
                        type="button"
                        onClick={() => handleDuplicate(s)}
                        title="Duplicate Show (+7 days)"
                        className="inline-flex items-center gap-1 px-3.5 py-2 rounded-full bg-[#1D1D28] border border-white/10 hover:border-[#2DD4BF] text-xs font-semibold text-[#2DD4BF]"
                      >
                        <Copy className="w-3.5 h-3.5" />
                        Duplicate
                      </button>
                      <button
                        type="button"
                        onClick={() => setStatusTarget(s)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#FFB020] text-[#0B0B0F] text-xs font-bold"
                      >
                        <SlidersHorizontal className="w-3.5 h-3.5" />
                        Status
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(s)}
                        aria-label={`Delete ${s.headline}`}
                        className="p-2 rounded-full border border-red-500/40 text-red-400 hover:bg-red-500/10"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </>
                  }
                />
              ))}
            </div>
            <Pagination pageInfo={pageInfo} onPageChange={setPage} />
          </>
        )}
      </div>

      <SlideOver
        open={Boolean(statusTarget)}
        onClose={() => setStatusTarget(null)}
        title="Show Lifecycle"
        subtitle={statusTarget?.headline}
      >
        {statusTarget && (
          <div className="space-y-5">
            <div className="flex items-center justify-between p-4 rounded-2xl bg-[#0B0B0F] border border-white/10">
              <span className="text-xs text-[#9A97A3]">Current Status</span>
              <StatusPill status={statusTarget.show_status} />
            </div>

            <div className="space-y-3">
              {statusTarget.show_status === 'idea' && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleTransition('go-live')}
                  className="w-full py-3.5 rounded-full bg-[#2DD4BF] text-[#0B0B0F] font-bold text-sm"
                >
                  Go Live
                </button>
              )}
              {['live', 'booking_closed'].includes(statusTarget.show_status) && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleTransition('open-booking')}
                  className="w-full py-3.5 rounded-full bg-[#FFB020] text-[#0B0B0F] font-bold text-sm"
                >
                  Open Booking
                </button>
              )}
              {statusTarget.show_status === 'booking_open' && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleTransition('close-booking')}
                  className="w-full py-3.5 rounded-full bg-orange-400 text-[#0B0B0F] font-bold text-sm"
                >
                  Close Booking
                </button>
              )}
              {['live', 'booking_open', 'booking_closed'].includes(statusTarget.show_status) && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleTransition('start')}
                  className="w-full py-3.5 rounded-full bg-[#FF5A5F] text-[#0B0B0F] font-bold text-sm"
                >
                  Start Show
                </button>
              )}
              {statusTarget.show_status === 'happening' && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleTransition('wrap')}
                  className="w-full py-3.5 rounded-full bg-teal-400 text-[#0B0B0F] font-bold text-sm"
                >
                  Wrap Show
                </button>
              )}
              {['idea', 'live', 'booking_open', 'booking_closed'].includes(
                statusTarget.show_status
              ) && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setCallOffTarget(statusTarget)}
                  className="w-full py-3.5 rounded-full border border-red-500/50 text-red-400 font-bold text-sm"
                >
                  Call Off Show
                </button>
              )}
            </div>
          </div>
        )}
      </SlideOver>

      <ConfirmSheet
        open={Boolean(callOffTarget)}
        onClose={() => setCallOffTarget(null)}
        onConfirm={handleCallOff}
        loading={busy}
        title="Call off this show?"
        message={`Calling off "${callOffTarget?.headline}" stops all new bookings immediately.`}
        confirmLabel="Yes, Call Off"
      />

      <ConfirmSheet
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={busy}
        title="Delete this show?"
        message={`If "${deleteTarget?.headline}" has zero bookings, it will be deleted. Otherwise it will be marked Called Off.`}
        confirmLabel="Confirm Delete"
      />
    </AppShell>
  );
}
