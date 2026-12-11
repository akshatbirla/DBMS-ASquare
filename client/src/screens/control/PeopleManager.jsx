import { Edit3, Power, Trash2, UserPlus } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { useDebounce } from '../../hooks/useDebounce';
import { useSession } from '../../hooks/useSession';
import { authService } from '../../services/authService';
import AppShell from '../../shell/AppShell';
import BreadcrumbTrail from '../../shell/BreadcrumbTrail';
import { roleDisplayName } from '../../utils/formatDay';
import ConfirmSheet from '../../widgets/ConfirmSheet';
import EmptyArena from '../../widgets/EmptyArena';
import Pagination from '../../widgets/Pagination';
import SearchPill from '../../widgets/SearchPill';
import SlideOver from '../../widgets/SlideOver';

export default function PeopleManager() {
  const { member: me } = useSession();
  const [members, setMembers] = useState([]);
  const [pageInfo, setPageInfo] = useState(null);
  const [q, setQ] = useState('');
  const [role, setRole] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  const [sheetOpen, setSheetOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [busy, setBusy] = useState(false);

  const [form, setForm] = useState({
    display_name: '',
    email: '',
    password: '',
    role: 'crew',
    phone: '',
    college: 'Acropolis Institute of Technology & Research',
    stream: '',
    study_year: '1',
  });

  const debouncedQ = useDebounce(q, 300);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await authService.listMembers({
        q: debouncedQ || undefined,
        role: role || undefined,
        page,
        limit: 12,
      });
      setMembers(res.items || []);
      setPageInfo(res.pageInfo);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [debouncedQ, role, page]);

  useEffect(() => {
    load();
  }, [load]);

  const openCreate = () => {
    setEditing(null);
    setForm({
      display_name: '',
      email: '',
      password: '',
      role: 'crew',
      phone: '',
      college: 'Acropolis Institute of Technology & Research',
      stream: '',
      study_year: '1',
    });
    setSheetOpen(true);
  };

  const openEdit = (m) => {
    setEditing(m);
    setForm({
      display_name: m.display_name || '',
      email: m.email || '',
      password: '',
      role: m.role,
      phone: m.phone || '',
      college: m.college || '',
      stream: m.stream || '',
      study_year: m.study_year ? String(m.study_year) : '1',
    });
    setSheetOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      if (editing) {
        await authService.updateMember(editing.id, {
          display_name: form.display_name,
          phone: form.phone,
          college: form.college,
          stream: form.stream,
          study_year: form.study_year ? Number(form.study_year) : null,
          role: form.role,
        });
        toast.success('Member updated');
      } else {
        await authService.createMember({
          ...form,
          study_year: form.study_year ? Number(form.study_year) : null,
        });
        toast.success('Member created');
      }
      setSheetOpen(false);
      await load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleToggle = async (m) => {
    try {
      await authService.toggleMember(m.id);
      toast.success(m.is_active ? 'Member deactivated' : 'Member activated');
      await load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setBusy(true);
    try {
      await authService.deleteMember(deleteTarget.id);
      toast.success('Member deleted');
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
                { label: 'People' },
              ]}
            />
            <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-[#F5F2EA]">
              People Manager
            </h1>
          </div>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#FFB020] hover:bg-[#E69E00] text-[#0B0B14] font-bold text-sm min-h-[48px]"
          >
            <UserPlus className="w-4 h-4" />
            Add Member
          </button>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <SearchPill
            value={q}
            onChange={(v) => {
              setQ(v);
              setPage(1);
            }}
            placeholder="Search name, email, stream..."
            className="flex-1"
          />
          <div className="flex flex-wrap gap-2">
            {[
              { id: '', label: 'All' },
              { id: 'admin', label: 'Control Room' },
              { id: 'crew', label: 'Crew Lead' },
              { id: 'guest', label: 'Guest' },
            ].map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => {
                  setRole(r.id);
                  setPage(1);
                }}
                className={`px-4 py-2 rounded-full text-xs font-semibold border min-h-[40px] ${
                  role === r.id
                    ? 'bg-[#FFB020] text-[#0B0B14] border-[#FFB020]'
                    : 'bg-[#171724] text-[#F5F2EA] border-[#2A2A40]'
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-20 bg-[#171724] rounded-[20px] animate-pulse" />
            ))}
          </div>
        ) : members.length === 0 ? (
          <EmptyArena title="No members match" subtitle="Try another search or role filter." />
        ) : (
          <>
            <div className="space-y-3">
              {members.map((m) => (
                <div
                  key={m.id}
                  className="bg-[#171724] border border-[#2A2A40] rounded-[20px] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-display font-bold text-[#F5F2EA]">{m.display_name}</p>
                      <span className="px-2.5 py-0.5 rounded-full bg-[#1F1F30] border border-[#2A2A40] text-[11px] font-semibold text-[#FFB020]">
                        {roleDisplayName(m.role)}
                      </span>
                      {!m.is_active && (
                        <span className="px-2.5 py-0.5 rounded-full bg-[#F87171]/15 border border-[#F87171]/40 text-[11px] font-semibold text-[#F87171]">
                          Inactive
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#9A9AB0] mt-1">
                      {m.email} {m.stream ? `• ${m.stream}` : ''}{' '}
                      {m.study_year ? `Yr ${m.study_year}` : ''}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEdit(m)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#1F1F30] border border-[#2A2A40] hover:border-[#FFB020] text-xs font-semibold text-[#F5F2EA]"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      Edit
                    </button>
                    {m.id !== me?.id && (
                      <>
                        <button
                          type="button"
                          onClick={() => handleToggle(m)}
                          title={m.is_active ? 'Deactivate' : 'Activate'}
                          className="p-2 rounded-full bg-[#1F1F30] border border-[#2A2A40] hover:border-[#FFB020] text-[#F5F2EA]"
                        >
                          <Power className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(m)}
                          aria-label={`Delete ${m.display_name}`}
                          className="p-2 rounded-full border border-[#F87171]/40 text-[#F87171] hover:bg-[#F87171]/10"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
            <Pagination pageInfo={pageInfo} onPageChange={setPage} />
          </>
        )}
      </div>

      <SlideOver
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title={editing ? 'Edit Member' : 'Create Member'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#9A9AB0] mb-1.5">
              Display Name *
            </label>
            <input
              type="text"
              value={form.display_name}
              onChange={(e) => setForm({ ...form, display_name: e.target.value })}
              className="w-full bg-[#0B0B14] border border-[#2A2A40] rounded-full px-4 py-3 text-sm text-[#F5F2EA]"
            />
          </div>
          {!editing && (
            <>
              <div>
                <label className="block text-xs font-semibold text-[#9A9AB0] mb-1.5">
                  Email *
                </label>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="w-full bg-[#0B0B14] border border-[#2A2A40] rounded-full px-4 py-3 text-sm text-[#F5F2EA]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#9A9AB0] mb-1.5">
                  Password (min 8 chars) *
                </label>
                <input
                  type="password"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  className="w-full bg-[#0B0B14] border border-[#2A2A40] rounded-full px-4 py-3 text-sm text-[#F5F2EA]"
                />
              </div>
            </>
          )}
          <div>
            <label className="block text-xs font-semibold text-[#9A9AB0] mb-1.5">Role</label>
            <select
              value={form.role}
              onChange={(e) => setForm({ ...form, role: e.target.value })}
              className="w-full bg-[#0B0B14] border border-[#2A2A40] rounded-full px-4 py-3 text-sm text-[#F5F2EA]"
            >
              <option value="guest">Guest</option>
              <option value="crew">Crew Lead</option>
              <option value="admin">Control Room (Admin)</option>
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#9A9AB0] mb-1.5">Stream</label>
              <input
                type="text"
                value={form.stream}
                onChange={(e) => setForm({ ...form, stream: e.target.value })}
                className="w-full bg-[#0B0B14] border border-[#2A2A40] rounded-full px-4 py-3 text-sm text-[#F5F2EA]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#9A9AB0] mb-1.5">Year</label>
              <select
                value={form.study_year}
                onChange={(e) => setForm({ ...form, study_year: e.target.value })}
                className="w-full bg-[#0B0B14] border border-[#2A2A40] rounded-full px-4 py-3 text-sm text-[#F5F2EA]"
              >
                {[1, 2, 3, 4, 5].map((y) => (
                  <option key={y} value={y}>
                    Year {y}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <button
            type="submit"
            disabled={busy}
            className="w-full py-3.5 rounded-full bg-[#FFB020] text-[#0B0B14] font-bold text-sm min-h-[48px]"
          >
            {busy ? 'Saving...' : editing ? 'Save Member' : 'Create Member'}
          </button>
        </form>
      </SlideOver>

      <ConfirmSheet
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={busy}
        title="Delete member?"
        message={`Permanently delete "${deleteTarget?.display_name}"? Their bookings will also be removed.`}
        confirmLabel="Delete Member"
      />
    </AppShell>
  );
}
