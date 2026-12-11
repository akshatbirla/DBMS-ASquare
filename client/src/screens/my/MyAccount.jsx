import { useState } from 'react';
import { toast } from 'sonner';
import { useSession } from '../../hooks/useSession';
import { authService } from '../../services/authService';
import AppShell from '../../shell/AppShell';
import { roleDisplayName } from '../../utils/formatDay';
import { validateDisplayName, validatePassword, validatePhone } from '../../utils/validators';

export default function MyAccount() {
  const { member, setMember } = useSession();

  const [form, setForm] = useState({
    display_name: member?.display_name || '',
    phone: member?.phone || '',
    college: member?.college || '',
    stream: member?.stream || '',
    study_year: member?.study_year ? String(member.study_year) : '',
  });
  const [pwForm, setPwForm] = useState({ oldPassword: '', newPassword: '' });
  const [busyProfile, setBusyProfile] = useState(false);
  const [busyPw, setBusyPw] = useState(false);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    const nErr = validateDisplayName(form.display_name);
    const pErr = validatePhone(form.phone);
    if (nErr || pErr) {
      toast.error(nErr || pErr);
      return;
    }
    setBusyProfile(true);
    try {
      const updated = await authService.updateMember(member.id, {
        ...form,
        study_year: form.study_year ? Number(form.study_year) : null,
      });
      setMember(updated);
      toast.success('Profile updated');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusyProfile(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (!pwForm.oldPassword) {
      toast.error('Enter your current password');
      return;
    }
    const pErr = validatePassword(pwForm.newPassword);
    if (pErr) {
      toast.error(pErr);
      return;
    }
    setBusyPw(true);
    try {
      await authService.updateMember(member.id, {
        oldPassword: pwForm.oldPassword,
        newPassword: pwForm.newPassword,
      });
      setPwForm({ oldPassword: '', newPassword: '' });
      toast.success('Password changed');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusyPw(false);
    }
  };

  return (
    <AppShell>
      <div className="max-w-2xl space-y-8">
        <div>
          <p className="text-xs uppercase tracking-widest text-[#FFB020] font-semibold">
            {roleDisplayName(member?.role)} Profile
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-[#F5F2EA] mt-1">
            My Account
          </h1>
        </div>

        <form
          onSubmit={handleSaveProfile}
          className="bg-[#171724] border border-[#2A2A40] rounded-[20px] p-6 sm:p-7 space-y-4"
        >
          <h2 className="font-display text-lg font-bold text-[#F5F2EA]">Personal Details</h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#9A9AB0] mb-1.5">
                Email (locked)
              </label>
              <input
                type="email"
                value={member?.email || ''}
                disabled
                className="w-full bg-[#0B0B14]/60 border border-[#2A2A40] rounded-full px-4 py-3 text-sm text-[#9A9AB0] cursor-not-allowed"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#9A9AB0] mb-1.5">
                Role (locked)
              </label>
              <input
                type="text"
                value={roleDisplayName(member?.role)}
                disabled
                className="w-full bg-[#0B0B14]/60 border border-[#2A2A40] rounded-full px-4 py-3 text-sm text-[#9A9AB0] cursor-not-allowed"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#9A9AB0] mb-1.5">
                Display Name
              </label>
              <input
                type="text"
                value={form.display_name}
                onChange={(e) => setForm({ ...form, display_name: e.target.value })}
                className="w-full bg-[#0B0B14] border border-[#2A2A40] focus:border-[#FFB020] rounded-full px-4 py-3 text-sm text-[#F5F2EA] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#9A9AB0] mb-1.5">Phone</label>
              <input
                type="tel"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full bg-[#0B0B14] border border-[#2A2A40] focus:border-[#FFB020] rounded-full px-4 py-3 text-sm text-[#F5F2EA] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#9A9AB0] mb-1.5">College</label>
            <input
              type="text"
              value={form.college}
              onChange={(e) => setForm({ ...form, college: e.target.value })}
              className="w-full bg-[#0B0B14] border border-[#2A2A40] focus:border-[#FFB020] rounded-full px-4 py-3 text-sm text-[#F5F2EA] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#9A9AB0] mb-1.5">Stream</label>
              <input
                type="text"
                value={form.stream}
                onChange={(e) => setForm({ ...form, stream: e.target.value })}
                className="w-full bg-[#0B0B14] border border-[#2A2A40] focus:border-[#FFB020] rounded-full px-4 py-3 text-sm text-[#F5F2EA] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#9A9AB0] mb-1.5">
                Study Year (1–5)
              </label>
              <select
                value={form.study_year}
                onChange={(e) => setForm({ ...form, study_year: e.target.value })}
                className="w-full bg-[#0B0B14] border border-[#2A2A40] focus:border-[#FFB020] rounded-full px-4 py-3 text-sm text-[#F5F2EA] focus:outline-none"
              >
                <option value="">Not set</option>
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
            disabled={busyProfile}
            className="px-6 py-3 rounded-full bg-[#FFB020] hover:bg-[#E69E00] text-[#0B0B14] font-bold text-sm min-h-[48px] disabled:opacity-50"
          >
            {busyProfile ? 'Saving...' : 'Save Changes'}
          </button>
        </form>

        <form
          onSubmit={handleChangePassword}
          className="bg-[#171724] border border-[#2A2A40] rounded-[20px] p-6 sm:p-7 space-y-4"
        >
          <h2 className="font-display text-lg font-bold text-[#F5F2EA]">Change Password</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#9A9AB0] mb-1.5">
                Current Password
              </label>
              <input
                type="password"
                value={pwForm.oldPassword}
                onChange={(e) => setPwForm({ ...pwForm, oldPassword: e.target.value })}
                className="w-full bg-[#0B0B14] border border-[#2A2A40] focus:border-[#FFB020] rounded-full px-4 py-3 text-sm text-[#F5F2EA] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#9A9AB0] mb-1.5">
                New Password (min 8 chars)
              </label>
              <input
                type="password"
                value={pwForm.newPassword}
                onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })}
                className="w-full bg-[#0B0B14] border border-[#2A2A40] focus:border-[#FFB020] rounded-full px-4 py-3 text-sm text-[#F5F2EA] focus:outline-none"
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={busyPw}
            className="px-6 py-3 rounded-full bg-[#1F1F30] border border-[#2A2A40] hover:border-[#FFB020] text-[#F5F2EA] font-semibold text-sm min-h-[48px] disabled:opacity-50"
          >
            {busyPw ? 'Updating...' : 'Update Password'}
          </button>
        </form>
      </div>
    </AppShell>
  );
}
