import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { authService } from '../../services/authService';
import AppShell from '../../shell/AppShell';
import { validatePassword } from '../../utils/validators';

export default function Reset() {
  const [searchParams] = useSearchParams();
  const [token, setToken] = useState(searchParams.get('token') || '');
  const [newPassword, setNewPassword] = useState('');
  const [errMsg, setErrMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!token.trim()) {
      setErrMsg('Reset token is required');
      return;
    }
    const pErr = validatePassword(newPassword);
    if (pErr) {
      setErrMsg(pErr);
      return;
    }
    setErrMsg('');
    setBusy(true);
    try {
      await authService.reset({ token: token.trim(), newPassword });
      toast.success('Password updated! Please sign in.');
      navigate('/signin', { replace: true });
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
          <h1 className="font-display text-2xl font-bold text-[#F5F2EA]">Set new password</h1>
          <p className="text-sm text-[#9A9AB0] mt-2">
            Tokens expire in 1 hour and can only be used once.
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
            <div>
              <label className="block text-xs font-semibold text-[#9A9AB0] mb-1.5">
                Reset Token
              </label>
              <input
                type="text"
                value={token}
                onChange={(e) => setToken(e.target.value)}
                placeholder="Paste reset token"
                className="w-full bg-[#0B0B14] border border-[#2A2A40] focus:border-[#FFB020] rounded-full px-4 py-3 text-sm text-[#F5F2EA] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#9A9AB0] mb-1.5">
                New Password (min 8 chars)
              </label>
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full bg-[#0B0B14] border border-[#2A2A40] focus:border-[#FFB020] rounded-full px-4 py-3 text-sm text-[#F5F2EA] focus:outline-none"
              />
            </div>

            {errMsg && <p className="text-xs text-[#F87171]">{errMsg}</p>}

            <button
              type="submit"
              disabled={busy}
              className="w-full py-3.5 rounded-full bg-[#FFB020] hover:bg-[#E69E00] text-[#0B0B14] font-bold text-sm min-h-[48px] disabled:opacity-50"
            >
              {busy ? 'Updating...' : 'Update Password'}
            </button>
          </form>

          <p className="text-xs text-[#9A9AB0] text-center mt-6">
            <Link to="/signin" className="text-[#FFB020] font-semibold hover:underline">
              Back to Sign In
            </Link>
          </p>
        </div>
      </div>
    </AppShell>
  );
}
