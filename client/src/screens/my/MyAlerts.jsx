import { Bell, CheckCheck } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { useSession } from '../../hooks/useSession';
import { authService } from '../../services/authService';
import AppShell from '../../shell/AppShell';
import { formatDateTime } from '../../utils/formatDay';
import EmptyArena from '../../widgets/EmptyArena';

export default function MyAlerts() {
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const { refreshAlerts } = useSession();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await authService.getAlerts();
      setAlerts(res.alerts || []);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleMarkSeen = async (id) => {
    try {
      await authService.markAlertSeen(id);
      setAlerts((prev) => prev.map((a) => (a.id === id ? { ...a, seen: true } : a)));
      await refreshAlerts();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleMarkAll = async () => {
    try {
      await authService.markAllAlertsSeen();
      setAlerts((prev) => prev.map((a) => ({ ...a, seen: true })));
      await refreshAlerts();
      toast.success('All alerts marked as seen');
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <AppShell>
      <div className="space-y-6 max-w-3xl">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-widest text-[#FFB020] font-semibold">
              Inbox
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-[#F5F2EA] mt-1">
              My Alerts
            </h1>
          </div>
          {alerts.some((a) => !a.seen) && (
            <button
              type="button"
              onClick={handleMarkAll}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#171724] border border-[#2A2A40] hover:border-[#FFB020] text-xs font-semibold text-[#F5F2EA] min-h-[42px]"
            >
              <CheckCheck className="w-4 h-4 text-[#FFB020]" />
              Mark all seen
            </button>
          )}
        </div>

        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-20 bg-[#171724] rounded-2xl animate-pulse" />
            ))}
          </div>
        ) : alerts.length === 0 ? (
          <EmptyArena
            title="All quiet here"
            subtitle="Booking confirmations and updates will appear here."
          />
        ) : (
          <div className="space-y-3">
            {alerts.map((a) => (
              <button
                key={a.id}
                type="button"
                onClick={() => !a.seen && handleMarkSeen(a.id)}
                className={`w-full text-left p-5 rounded-[20px] border transition-colors flex items-start gap-4 ${
                  a.seen
                    ? 'bg-[#171724] border-[#2A2A40]'
                    : 'bg-[#1F1F30] border-[#FFB020]/50'
                }`}
              >
                <div
                  className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${
                    a.seen ? 'bg-[#0B0B14] text-[#9A9AB0]' : 'bg-[#FFB020] text-[#0B0B14]'
                  }`}
                >
                  <Bell className="w-4 h-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-display font-bold text-sm text-[#F5F2EA]">{a.heading}</p>
                    {!a.seen && (
                      <span className="px-2 py-0.5 rounded-full bg-[#FFB020]/20 text-[#FFB020] text-[10px] font-bold">
                        NEW
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[#9A9AB0] mt-1">{a.body}</p>
                  <p className="text-[11px] text-[#9A9AB0]/70 mt-2">
                    {formatDateTime(a.created_at)}
                  </p>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
