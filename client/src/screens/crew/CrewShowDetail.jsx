import { CheckSquare, Edit3, Play, Square, Users } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { showService } from '../../services/showService';
import AppShell from '../../shell/AppShell';
import BreadcrumbTrail from '../../shell/BreadcrumbTrail';
import { formatGateTime, formatRupees, formatShowDay } from '../../utils/formatDay';
import SeatMeter from '../../widgets/SeatMeter';
import SlideOver from '../../widgets/SlideOver';
import StatusPill from '../../widgets/StatusPill';

export default function CrewShowDetail() {
  const { id } = useParams();
  const [show, setShow] = useState(null);
  const [loading, setLoading] = useState(true);
  const [editOpen, setEditOpen] = useState(false);
  const [form, setForm] = useState({ details: '', place: '', gates_open: '', gates_close: '' });
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await showService.getShow(id);
      setShow(data);
      setForm({
        details: data.details || '',
        place: data.place || '',
        gates_open: String(data.gates_open || '').slice(0, 5),
        gates_close: String(data.gates_close || '').slice(0, 5),
      });
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.details.trim() || !form.place.trim()) {
      toast.error('Details and venue are required');
      return;
    }
    if (form.gates_close <= form.gates_open) {
      toast.error('Gates close must be after gates open');
      return;
    }
    setBusy(true);
    try {
      await showService.updateShow(id, form);
      setEditOpen(false);
      toast.success('Show details updated');
      await load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleTransition = async (action) => {
    setBusy(true);
    try {
      await showService.transition(id, action);
      toast.success('Show status updated');
      await load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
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
            { label: 'Overview', to: '/crew/overview' },
            { label: 'Shows', to: '/crew/shows' },
            { label: show.headline },
          ]}
        />

        <div className="bg-[#171724] border border-[#2A2A40] rounded-[20px] p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <StatusPill status={show.show_status} />
                <span className="text-xs px-3 py-1 rounded-full bg-[#1F1F30] border border-[#2A2A40] text-[#9A9AB0]">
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
              <button
                type="button"
                onClick={() => setEditOpen(true)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#1F1F30] border border-[#2A2A40] hover:border-[#FFB020] text-xs font-semibold text-[#F5F2EA] min-h-[42px]"
              >
                <Edit3 className="w-3.5 h-3.5 text-[#FFB020]" />
                Update Venue / Time
              </button>
              <Link
                to={`/crew/shows/${id}/guests`}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#1F1F30] border border-[#2A2A40] hover:border-[#FFB020] text-xs font-semibold text-[#F5F2EA] min-h-[42px]"
              >
                <Users className="w-3.5 h-3.5 text-[#FFB020]" />
                Guest List
              </Link>
              <Link
                to={`/crew/shows/${id}/checkin`}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#FFB020] text-[#0B0B14] text-xs font-bold min-h-[42px]"
              >
                <CheckSquare className="w-3.5 h-3.5" />
                Gate Check-in
              </Link>
            </div>
          </div>

          <p className="text-sm text-[#9A9AB0] leading-relaxed">{show.details}</p>

          <SeatMeter freeSeats={show.free_seats} seatLimit={show.seat_limit} />

          <div className="flex flex-wrap gap-3 pt-2">
            {['live', 'booking_open', 'booking_closed'].includes(show.show_status) && (
              <button
                type="button"
                disabled={busy}
                onClick={() => handleTransition('start')}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#FF6B4A] text-[#0B0B14] text-xs font-bold min-h-[42px]"
              >
                <Play className="w-3.5 h-3.5" />
                Start Show
              </button>
            )}
            {show.show_status === 'happening' && (
              <button
                type="button"
                disabled={busy}
                onClick={() => handleTransition('wrap')}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-teal-400 text-[#0B0B14] text-xs font-bold min-h-[42px]"
              >
                <Square className="w-3.5 h-3.5" />
                Wrap Show
              </button>
            )}
          </div>
        </div>
      </div>

      <SlideOver
        open={editOpen}
        onClose={() => setEditOpen(false)}
        title="Crew Show Update"
        subtitle="Crew Leads can update description, venue, and gate times only."
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#9A9AB0] mb-1.5">Venue</label>
            <input
              type="text"
              value={form.place}
              onChange={(e) => setForm({ ...form, place: e.target.value })}
              className="w-full bg-[#0B0B14] border border-[#2A2A40] focus:border-[#FFB020] rounded-full px-4 py-3 text-sm text-[#F5F2EA] focus:outline-none"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#9A9AB0] mb-1.5">
                Gates Open
              </label>
              <input
                type="time"
                value={form.gates_open}
                onChange={(e) => setForm({ ...form, gates_open: e.target.value })}
                className="w-full bg-[#0B0B14] border border-[#2A2A40] focus:border-[#FFB020] rounded-full px-4 py-3 text-sm text-[#F5F2EA] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#9A9AB0] mb-1.5">
                Gates Close
              </label>
              <input
                type="time"
                value={form.gates_close}
                onChange={(e) => setForm({ ...form, gates_close: e.target.value })}
                className="w-full bg-[#0B0B14] border border-[#2A2A40] focus:border-[#FFB020] rounded-full px-4 py-3 text-sm text-[#F5F2EA] focus:outline-none"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#9A9AB0] mb-1.5">Details</label>
            <textarea
              rows={4}
              value={form.details}
              onChange={(e) => setForm({ ...form, details: e.target.value })}
              className="w-full bg-[#0B0B14] border border-[#2A2A40] focus:border-[#FFB020] rounded-2xl p-4 text-sm text-[#F5F2EA] focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={busy}
            className="w-full py-3.5 rounded-full bg-[#FFB020] hover:bg-[#E69E00] text-[#0B0B14] font-bold text-sm min-h-[48px]"
          >
            {busy ? 'Saving...' : 'Save Permitted Fields'}
          </button>
        </form>
      </SlideOver>
    </AppShell>
  );
}
