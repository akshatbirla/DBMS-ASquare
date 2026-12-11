import { ArrowRight, Lock, Mail } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { BRAND_NAME } from '../../config/brand';
import { useSession } from '../../hooks/useSession';
import { authService } from '../../services/authService';
import AppShell from '../../shell/AppShell';
import { roleHomePath } from '../../utils/formatDay';
import { validateEmail, validatePassword } from '../../utils/validators';

export default function SignIn() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  const { setSession } = useSession();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const nextPath = searchParams.get('next');

  const handleSubmit = async (e) => {
    e.preventDefault();
    const eErr = validateEmail(email);
    const pErr = validatePassword(password);
    if (eErr || pErr) {
      setErrors({ email: eErr, password: pErr });
      return;
    }
    setErrors({});
    setBusy(true);
    try {
      const { token, member } = await authService.signin({ email: email.trim(), password });
      await setSession(token, member);
      toast.success(`Welcome back, ${member.display_name}`);
      navigate(nextPath || roleHomePath(member.role), { replace: true });
    } catch (err) {
      toast.error(err.message);
      setErrors({ form: err.message });
    } finally {
      setBusy(false);
    }
  };

  return (
    <AppShell showRail={false} showSearch={false}>
      <div className="max-w-md mx-auto py-8 sm:py-14">
        <div className="bg-[#171724] border border-[#2A2A40] rounded-[20px] p-7 sm:p-9 shadow-deep">
          <p className="text-xs uppercase tracking-widest text-[#FFB020] font-semibold">
            {BRAND_NAME} Pass Gate
          </p>
          <h1 className="font-display text-3xl font-bold text-[#F5F2EA] mt-2">
            Sign in to your arena
          </h1>
          <p className="text-sm text-[#9A9AB0] mt-2">
            Access your passes, crew schedule, or Control Room.
          </p>

          <form onSubmit={handleSubmit} className="mt-7 space-y-5" noValidate>
            {errors.form && (
              <div className="p-3.5 rounded-2xl bg-[#F87171]/10 border border-[#F87171]/40 text-xs text-[#F87171]">
                {errors.form}
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-[#9A9AB0] mb-2">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#9A9AB0] absolute left-4 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@festora.local"
                  className="w-full bg-[#0B0B14] border border-[#2A2A40] focus:border-[#FFB020] rounded-full pl-11 pr-4 py-3 text-sm text-[#F5F2EA] focus:outline-none"
                />
              </div>
              {errors.email && <p className="text-xs text-[#F87171] mt-1.5">{errors.email}</p>}
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-xs font-semibold text-[#9A9AB0]">Password</label>
                <Link to="/forgot" className="text-xs text-[#FFB020] hover:underline">
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#9A9AB0] absolute left-4 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-[#0B0B14] border border-[#2A2A40] focus:border-[#FFB020] rounded-full pl-11 pr-4 py-3 text-sm text-[#F5F2EA] focus:outline-none"
                />
              </div>
              {errors.password && (
                <p className="text-xs text-[#F87171] mt-1.5">{errors.password}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={busy}
              className="w-full py-3.5 rounded-full bg-[#FFB020] hover:bg-[#E69E00] text-[#0B0B14] font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-50 min-h-[48px]"
            >
              <span>{busy ? 'Signing in...' : 'Sign In'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <p className="text-xs text-[#9A9AB0] text-center mt-6">
            New to {BRAND_NAME}?{' '}
            <Link to="/join" className="text-[#FFB020] font-semibold hover:underline">
              Create a Guest account
            </Link>
          </p>
        </div>
      </div>
    </AppShell>
  );
}
