import { Edit3, Plus, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { showService } from '../../services/showService';
import AppShell from '../../shell/AppShell';
import BreadcrumbTrail from '../../shell/BreadcrumbTrail';
import ConfirmSheet from '../../widgets/ConfirmSheet';
import SlideOver from '../../widgets/SlideOver';

export default function TagManager() {
  const [tags, setTags] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [form, setForm] = useState({ tag_name: '', tag_note: '', tag_colour: '#FFB020' });
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await showService.listTags();
      setTags(data || []);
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
    setForm({ tag_name: '', tag_note: '', tag_colour: '#FFB020' });
    setSheetOpen(true);
  };

  const openEdit = (t) => {
    setEditing(t);
    setForm({
      tag_name: t.tag_name,
      tag_note: t.tag_note || '',
      tag_colour: t.tag_colour || '#FFB020',
    });
    setSheetOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.tag_name.trim()) {
      toast.error('Tag name is required');
      return;
    }
    setBusy(true);
    try {
      if (editing) {
        await showService.updateTag(editing.id, form);
        toast.success('Tag updated');
      } else {
        await showService.createTag(form);
        toast.success('Tag created');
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
      await showService.deleteTag(deleteTarget.id);
      toast.success('Tag deleted');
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
                { label: 'Tags' },
              ]}
            />
            <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-[#F5F2EA]">
              Tag Manager
            </h1>
          </div>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#FFB020] hover:bg-[#E69E00] text-[#0B0B14] font-bold text-sm min-h-[48px]"
          >
            <Plus className="w-4 h-4" />
            New Tag
          </button>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-32 bg-[#171724] rounded-[20px] animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {tags.map((t) => (
              <div
                key={t.id}
                className="bg-[#171724] border border-[#2A2A40] rounded-[20px] p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-2 font-display text-lg font-bold text-[#F5F2EA]">
                      <span
                        className="w-3 h-3 rounded-full"
                        style={{ backgroundColor: t.tag_colour || '#FFB020' }}
                      />
                      {t.tag_name}
                    </span>
                    <span className="px-3 py-1 rounded-full bg-[#0B0B14] border border-[#2A2A40] text-xs font-semibold text-[#FFB020]">
                      {t.show_count ?? 0} shows
                    </span>
                  </div>
                  <p className="text-xs text-[#9A9AB0]">{t.tag_note || 'No description'}</p>
                </div>

                <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#2A2A40]">
                  <button
                    type="button"
                    onClick={() => openEdit(t)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#1F1F30] border border-[#2A2A40] hover:border-[#FFB020] text-xs font-semibold text-[#F5F2EA]"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(t)}
                    aria-label={`Delete ${t.tag_name}`}
                    className="p-2 rounded-full border border-[#F87171]/40 text-[#F87171] hover:bg-[#F87171]/10"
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
        title={editing ? 'Edit Tag' : 'Create Tag'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#9A9AB0] mb-1.5">Tag Name *</label>
            <input
              type="text"
              value={form.tag_name}
              onChange={(e) => setForm({ ...form, tag_name: e.target.value })}
              className="w-full bg-[#0B0B14] border border-[#2A2A40] focus:border-[#FFB020] rounded-full px-4 py-3 text-sm text-[#F5F2EA] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#9A9AB0] mb-1.5">Colour</label>
            <input
              type="color"
              value={form.tag_colour}
              onChange={(e) => setForm({ ...form, tag_colour: e.target.value })}
              className="w-16 h-10 rounded-xl bg-[#0B0B14] border border-[#2A2A40] cursor-pointer"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#9A9AB0] mb-1.5">One-line Note</label>
            <textarea
              rows={3}
              value={form.tag_note}
              onChange={(e) => setForm({ ...form, tag_note: e.target.value })}
              className="w-full bg-[#0B0B14] border border-[#2A2A40] focus:border-[#FFB020] rounded-2xl p-4 text-sm text-[#F5F2EA] focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={busy}
            className="w-full py-3.5 rounded-full bg-[#FFB020] hover:bg-[#E69E00] text-[#0B0B14] font-bold text-sm min-h-[48px]"
          >
            {busy ? 'Saving...' : editing ? 'Save Tag' : 'Create Tag'}
          </button>
        </form>
      </SlideOver>

      <ConfirmSheet
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={busy}
        title="Delete this tag?"
        message={`Delete "${deleteTarget?.tag_name}"? Tags in use by any show cannot be deleted (ON DELETE RESTRICT).`}
        confirmLabel="Delete Tag"
      />
    </AppShell>
  );
}
