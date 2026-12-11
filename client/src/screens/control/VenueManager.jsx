import { Edit3, MapPin, Plus, Trash2, Video } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { orderService } from '../../services/orderService';
import AppShell from '../../shell/AppShell';
import BreadcrumbTrail from '../../shell/BreadcrumbTrail';
import ConfirmSheet from '../../widgets/ConfirmSheet';
import SlideOver from '../../widgets/SlideOver';

export default function VenueManager() {
  const [venues, setVenues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [busy, setBusy] = useState(false);

  const [form, setForm] = useState({
    venue_name: '',
    address: '',
    city: 'Indore',
    capacity: '200',
    is_online: false,
    meeting_link: '',
  });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setVenues((await orderService.listVenues()) || []);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const openCreate = () => {
    setEditing(null);
    setForm({
      venue_name: '',
      address: '',
      city: 'Indore',
      capacity: '200',
      is_online: false,
      meeting_link: '',
    });
    setSheetOpen(true);
  };

  const openEdit = (v) => {
    setEditing(v);
    setForm({
      venue_name: v.venue_name,
      address: v.address || '',
      city: v.city || '',
      capacity: v.capacity ? String(v.capacity) : '',
      is_online: Boolean(v.is_online),
      meeting_link: v.meeting_link || '',
    });
    setSheetOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const payload = {
        ...form,
        capacity: form.capacity ? Number(form.capacity) : null,
      };
      if (editing) {
        await orderService.updateVenue(editing.id, payload);
        toast.success('Venue updated');
      } else {
        await orderService.createVenue(payload);
        toast.success('Venue created');
      }
      setSheetOpen(false);
      await load();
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
      await orderService.deleteVenue(deleteTarget.id);
      toast.success('Venue deleted');
      setDeleteTarget(null);
      await load();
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
                { label: 'Venues' },
              ]}
            />
            <h1 className="font-display text-3xl sm:text-4xl font-extrabold uppercase text-[#F5F2EA]">
              Venue Manager
            </h1>
          </div>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#FFB020] hover:bg-[#E69E00] text-[#0B0B0F] font-bold text-sm min-h-[48px]"
          >
            <Plus className="w-4 h-4" />
            New Venue
          </button>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[1, 2].map((n) => (
              <div key={n} className="h-32 bg-[#15151D] rounded-[20px] animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {venues.map((v) => (
              <div
                key={v.id}
                className="bg-[#15151D] border border-white/10 rounded-[20px] p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-2 font-display text-lg font-bold text-[#F5F2EA]">
                      {v.is_online ? (
                        <Video className="w-4 h-4 text-[#2DD4BF]" />
                      ) : (
                        <MapPin className="w-4 h-4 text-[#FFB020]" />
                      )}
                      {v.venue_name}
                    </span>
                    <span className="px-3 py-1 rounded-full bg-[#0B0B0F] border border-white/10 text-xs text-[#9A97A3]">
                      {v.show_count ?? 0} shows
                    </span>
                  </div>
                  <p className="text-xs text-[#9A97A3]">
                    {v.is_online
                      ? v.meeting_link || 'Online stage'
                      : `${v.address || ''} ${v.city ? `• ${v.city}` : ''}`}
                  </p>
                  {v.capacity && (
                    <p className="text-xs font-mono text-[#FFB020]">Capacity: {v.capacity}</p>
                  )}
                </div>

                <div className="flex justify-end gap-2 pt-3 border-t border-white/10">
                  <button
                    type="button"
                    onClick={() => openEdit(v)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#1D1D28] border border-white/10 hover:border-[#FFB020] text-xs font-semibold text-[#F5F2EA]"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(v)}
                    aria-label={`Delete ${v.venue_name}`}
                    className="p-2 rounded-full border border-red-500/40 text-red-400 hover:bg-red-500/10"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <SlideOver
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title={editing ? 'Edit Venue' : 'Create Venue'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#9A97A3] mb-1.5">
              Venue Name *
            </label>
            <input
              type="text"
              value={form.venue_name}
              onChange={(e) => setForm({ ...form, venue_name: e.target.value })}
              className="w-full bg-[#0B0B0F] border border-white/10 rounded-full px-4 py-3 text-sm text-[#F5F2EA]"
            />
          </div>

          <label className="flex items-center gap-2.5 text-xs text-[#F5F2EA] cursor-pointer">
            <input
              type="checkbox"
              checked={form.is_online}
              onChange={(e) => setForm({ ...form, is_online: e.target.checked })}
              className="accent-[#FFB020] w-4 h-4"
            />
            <span>Online Venue (Zoom / Meet / Stream)</span>
          </label>

          {form.is_online ? (
            <div>
              <label className="block text-xs font-semibold text-[#9A97A3] mb-1.5">
                Meeting Link
              </label>
              <input
                type="url"
                value={form.meeting_link}
                onChange={(e) => setForm({ ...form, meeting_link: e.target.value })}
                placeholder="https://meet.festora.local/..."
                className="w-full bg-[#0B0B0F] border border-white/10 rounded-full px-4 py-3 text-sm text-[#F5F2EA]"
              />
            </div>
          ) : (
            <div>
              <label className="block text-xs font-semibold text-[#9A97A3] mb-1.5">
                Address *
              </label>
              <input
                type="text"
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                className="w-full bg-[#0B0B0F] border border-white/10 rounded-full px-4 py-3 text-sm text-[#F5F2EA]"
              />
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#9A97A3] mb-1.5">City</label>
              <input
                type="text"
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
                className="w-full bg-[#0B0B0F] border border-white/10 rounded-full px-4 py-3 text-sm text-[#F5F2EA]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#9A97A3] mb-1.5">
                Capacity
              </label>
              <input
                type="number"
                min="1"
                value={form.capacity}
                onChange={(e) => setForm({ ...form, capacity: e.target.value })}
                className="w-full bg-[#0B0B0F] border border-white/10 rounded-full px-4 py-3 text-sm text-[#F5F2EA]"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={busy}
            className="w-full py-3.5 rounded-full bg-[#FFB020] text-[#0B0B0F] font-bold text-sm min-h-[48px]"
          >
            {busy ? 'Saving...' : editing ? 'Save Venue' : 'Create Venue'}
          </button>
        </form>
      </SlideOver>

      <ConfirmSheet
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={busy}
        title="Delete venue?"
        message={`Delete "${deleteTarget?.venue_name}"? Venues referenced by shows cannot be deleted.`}
        confirmLabel="Delete Venue"
      />
    </AppShell>
  );
}
