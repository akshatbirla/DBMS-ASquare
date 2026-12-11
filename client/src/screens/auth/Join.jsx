import { ArrowRight } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { BRAND_NAME } from '../../config/brand';
import { useSession } from '../../hooks/useSession';
import { authService } from '../../services/authService';
import AppShell from '../../shell/AppShell';
import {
  validateDisplayName,
  validateEmail,
  validatePassword,
  validatePhone,
} from '../../utils/validators';

export default function Join() {
  const [form, setForm] = useState({
    display_name: '',
    email: '',
    password: '',
    phone: '',
    college: '',
    stream: '',
    study_year: '1',
  });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  const { setSession } = useSession();
  const navigate = useNavigate();

  const update = (key, val) => setForm((prev) => ({ ...prev, [key]: val }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    const nextErrors = {
      display_name: validateDisplayName(form.display_name),
      email: validateEmail(form.email),
      password: validatePassword(form.password),
      phone: validatePhone(form.phone),
    };
    const hasErr = Object.values(nextErrors).some(Boolean);
    if (hasErr) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    setBusy(true);
    try {
      const { token, member } = await authService.join({
        ...form,
        study_year: form.study_year ? Number(form.study_year) : undefined,
      });
      await setSession(token, member);
      toast.success(`Welcome to ${BRAND_NAME}, ${member.display_name}!`);
      navigate('/my/home', { replace: true });
    } catch (err) {
      toast.error(err.message);
      setErrors({ form: err.message });
    } finally {
      setBusy(false);
    }
  };

  return (
    <AppShell showRail={false} showSearch={false}>
      <div className="max-w-lg mx-auto py-6 sm:py-10">
        <div className="bg-[#171724] border border-[#2A2A40] rounded-[20px] p-7 sm:p-9 shadow-deep">
          <p className="text-xs uppercase tracking-widest text-[#FFB020] font-semibold">
            Guest Registration
          </p>
          <h1 className="font-display text-3xl font-bold text-[#F5F2EA] mt-2">
            Join {BRAND_NAME}
          </h1>
          <p className="text-sm text-[#9A9AB0] mt-2">
            Create your campus pass account to explore and book shows.
          </p>

          <form onSubmit={handleSubmit} className="mt-7 space-y-4" noValidate>
            {errors.form && (
              <div className="p-3.5 rounded-2xl bg-[#F87171]/10 border border-[#F87171]/40 text-xs text-[#F87171]">
                {errors.form}
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-[#9A9AB0] mb-1.5">
                Display Name *
              </label>
              <input
                type="text"
                value={form.display_name}
                onChange={(e) => update('display_name', e.target.value)}
                placeholder="Kabir Singh"
                className="w-full bg-[#0B0B14] border border-[#2A2A40] focus:border-[#FFB020] rounded-full px-4 py-3 text-sm text-[#F5F2EA] focus:outline-none"
              />
              {errors.display_name && (
                <p className="text-xs text-[#F87171] mt-1">{errors.display_name}</p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#9A9AB0] mb-1.5">
                  Email *
                </label>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => update('email', e.target.value)}
                  placeholder="kabir@festora.local"
                  className="w-full bg-[#0B0B14] border border-[#2A2A40] focus:border-[#FFB020] rounded-full px-4 py-3 text-sm text-[#F5F2EA] focus:outline-none"
                />
                {errors.email && <p className="text-xs text-[#F87171] mt-1">{errors.email}</p>}
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#9A9AB0] mb-1.5">
                  Phone (10 digits)
                </label>
                <input
                  type="tel"
                  value={form.phone}
                  onChange={(e) => update('phone', e.target.value)}
                  placeholder="9826011104"
                  className="w-full bg-[#0B0B14] border border-[#2A2A40] focus:border-[#FFB020] rounded-full px-4 py-3 text-sm text-[#F5F2EA] focus:outline-none"
                />
                {errors.phone && <p className="text-xs text-[#F87171] mt-1">{errors.phone}</p>}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#9A9AB0] mb-1.5">
                Password (min 8 chars) *
              </label>
              <input
                type="password"
                value={form.password}
                onChange={(e) => update('password', e.target.value)}
                placeholder="At least 8 characters"
                className="w-full bg-[#0B0B14] border border-[#2A2A40] focus:border-[#FFB020] rounded-full px-4 py-3 text-sm text-[#F5F2EA] focus:outline-none"
              />
              {errors.password && (
                <p className="text-xs text-[#F87171] mt-1">{errors.password}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#9A9AB0] mb-1.5">
                College
              </label>
              <input
                type="text"
                value={form.college}
                onChange={(e) => update('college', e.target.value)}
                placeholder="Acropolis Institute of Technology & Research"
                className="w-full bg-[#0B0B14] border border-[#2A2A40] focus:border-[#FFB020] rounded-full px-4 py-3 text-sm text-[#F5F2EA] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#9A9AB0] mb-1.5">
                  Stream / Branch
                </label>
                <input
                  type="text"
                  value={form.stream}
                  onChange={(e) => update('stream', e.target.value)}
                  placeholder="CSE, ECE, Design..."
                  className="w-full bg-[#0B0B14] border border-[#2A2A40] focus:border-[#FFB020] rounded-full px-4 py-3 text-sm text-[#F5F2EA] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#9A9AB0] mb-1.5">
                  Study Year (1–5)
                </label>
                <select
                  value={form.study_year}
                  onChange={(e) => update('study_year', e.target.value)}
                  className="w-full bg-[#0B0B14] border border-[#2A2A40] focus:border-[#FFB020] rounded-full px-4 py-3 text-sm text-[#F5F2EA] focus:outline-none"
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
              className="w-full mt-2 py-3.5 rounded-full bg-[#FFB020] hover:bg-[#E69E00] text-[#0B0B14] font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-50 min-h-[48px]"
            >
              <span>{busy ? 'Creating account...' : 'Create Guest Account'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <p className="text-xs text-[#9A9AB0] text-center mt-6">
            Already have a pass account?{' '}
            <Link to="/signin" className="text-[#FFB020] font-semibold hover:underline">
              Sign In
            </Link>
          </p>
        </div>
      </div>
    </AppShell>
  );
}
