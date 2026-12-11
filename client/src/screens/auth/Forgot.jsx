import { KeyRound } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { authService } from '../../services/authService';
import AppShell from '../../shell/AppShell';
import { validateEmail } from '../../utils/validators';

export default function Forgot() {
  const [email, setEmail] = useState('');
  const [errMsg, setErrMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    const v = validateEmail(email);
    if (v) {
      setErrMsg(v);
      return;
    }
    setErrMsg('');
    setBusy(true);
    try {
      const data = await authService.forgot(email.trim());
      setResult(data);
      toast.success('Reset token generated');
    } catch (err) {
      toast.error(err.message);
      setErrMsg(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AppShell showRail={false} showSearch={false}>
      <div className="max-w-md mx-auto py-10">
        <div className="bg-[#171724] border border-[#2A2A40] rounded-[20px] p-7 sm:p-9 shadow-deep">
          <div className="w-12 h-12 rounded-2xl bg-[#1F1F30] border border-[#2A2A40] flex items-center justify-center text-[#FFB020] mb-4">
            <KeyRound className="w-5 h-5" />
          </div>
          <h1 className="font-display text-2xl font-bold text-[#F5F2EA]">Reset your password</h1>
          <p className="text-sm text-[#9A9AB0] mt-2">
            Enter your registered email to generate a one-time reset token.
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
            <div>
              <label className="block text-xs font-semibold text-[#9A9AB0] mb-1.5">
                Email Address
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@festora.local"
                className="w-full bg-[#0B0B14] border border-[#2A2A40] focus:border-[#FFB020] rounded-full px-4 py-3 text-sm text-[#F5F2EA] focus:outline-none"
              />
              {errMsg && <p className="text-xs text-[#F87171] mt-1.5">{errMsg}</p>}
            </div>

            <button
              type="submit"
              disabled={busy}
              className="w-full py-3.5 rounded-full bg-[#FFB020] hover:bg-[#E69E00] text-[#0B0B14] font-bold text-sm min-h-[48px] disabled:opacity-50"
            >
              {busy ? 'Generating...' : 'Send Reset Link'}
            </button>
          </form>

          {result && (
            <div className="mt-6 p-4 rounded-2xl bg-[#0B0B14] border border-[#FFB020]/40 space-y-3">
              <p className="text-xs text-[#F5F2EA]">{result.note}</p>
              {result.demoToken && (
                <>
                  <p className="text-[11px] uppercase tracking-wider text-[#FFB020] font-semibold">
                    Demo mode — no email service configured
                  </p>
                  <code className="block text-xs text-[#9A9AB0] break-all bg-[#171724] p-2.5 rounded-xl border border-[#2A2A40]">
                    {result.demoToken}
                  </code>
                  <button
                    type="button"
                    onClick={() => navigate(`/reset?token=${encodeURIComponent(result.demoToken)}`)}
                    className="w-full py-2.5 rounded-full bg-[#FFB020] text-[#0B0B14] text-xs font-bold min-h-[42px]"
                  >
                    Open Reset Screen
                  </button>
                </>
              )}
            </div>
          )}

          <p className="text-xs text-[#9A9AB0] text-center mt-6">
            Remembered it?{' '}
            <Link to="/signin" className="text-[#FFB020] font-semibold hover:underline">
              Back to Sign In
            </Link>
          </p>
        </div>
      </div>
    </AppShell>
  );
}
