import { Bell, Compass, Ticket, User } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useSession } from '../../hooks/useSession';
import { authService } from '../../services/authService';
import { bookingService } from '../../services/bookingService';
import AppShell from '../../shell/AppShell';
import { formatDateTime } from '../../utils/formatDay';
import BentoStat from '../../widgets/BentoStat';
import EmptyArena from '../../widgets/EmptyArena';
import PassCard from '../../widgets/PassCard';

export default function MyHome() {
  const { member } = useSession();
  const [passes, setPasses] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;
    Promise.all([bookingService.getMyPasses(), authService.getAlerts()])
      .then(([pRes, aRes]) => {
        if (!active) return;
        setPasses(pRes || []);
        setAlerts(aRes.alerts || []);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const activePasses = passes.filter((p) => p.booking_state === 'booked');
  const nextPass = activePasses[0] || passes[0] || null;

  return (
    <AppShell>
      <div className="space-y-8">
        <div>
          <p className="text-xs uppercase tracking-widest text-[#FFB020] font-semibold">
            Guest Arena
          </p>
          <h1 className="font-display text-3xl sm:text-5xl font-extrabold text-[#F5F2EA] mt-1">
            Good evening, {member?.display_name?.split(' ')[0] || 'Guest'}
          </h1>
        </div>

        {/* Bento Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-8 space-y-5">
            <div className="bg-[#171724] border border-[#2A2A40] rounded-[20px] p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-display text-lg font-bold text-[#F5F2EA]">My Next Pass</h2>
                <Link to="/my/passes" className="text-xs font-semibold text-[#FFB020] hover:underline">
                  View all passes
                </Link>
              </div>
              {loading ? (
                <div className="h-28 bg-[#1F1F30] rounded-2xl animate-pulse" />
              ) : nextPass ? (
                <PassCard pass={nextPass} />
              ) : (
                <EmptyArena
                  title="No passes booked yet"
                  subtitle="Head to the poster wall and lock in your first campus show."
                  actionLabel="Explore Shows"
                  onAction={() => navigate('/explore')}
                />
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Link
                to="/my/passes"
                className="bg-[#171724] border border-[#2A2A40] hover:border-[#FFB020] rounded-[20px] p-5 transition-colors"
              >
                <Ticket className="w-6 h-6 text-[#FFB020] mb-3" />
                <p className="font-display font-bold text-[#F5F2EA]">My Passes</p>
                <p className="text-xs text-[#9A9AB0] mt-1">View codes &amp; cancel</p>
              </Link>
              <Link
                to="/explore"
                className="bg-[#171724] border border-[#2A2A40] hover:border-[#FFB020] rounded-[20px] p-5 transition-colors"
              >
                <Compass className="w-6 h-6 text-[#FFB020] mb-3" />
                <p className="font-display font-bold text-[#F5F2EA]">Explore Shows</p>
                <p className="text-xs text-[#9A9AB0] mt-1">Browse poster wall</p>
              </Link>
              <Link
                to="/my/account"
                className="bg-[#171724] border border-[#2A2A40] hover:border-[#FFB020] rounded-[20px] p-5 transition-colors"
              >
                <User className="w-6 h-6 text-[#FFB020] mb-3" />
                <p className="font-display font-bold text-[#F5F2EA]">My Account</p>
                <p className="text-xs text-[#9A9AB0] mt-1">Profile &amp; password</p>
              </Link>
            </div>
          </div>

          <div className="lg:col-span-4 space-y-5">
            <BentoStat
              label="Total Bookings"
              value={passes.length}
              hint={`${activePasses.length} active upcoming pass${activePasses.length === 1 ? '' : 'es'}`}
              accent
              icon={Ticket}
            />

            <div className="bg-[#171724] border border-[#2A2A40] rounded-[20px] p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <Bell className="w-4 h-4 text-[#FFB020]" />
                  <h2 className="font-display text-base font-bold text-[#F5F2EA]">Recent Alerts</h2>
                </div>
                <Link to="/my/alerts" className="text-xs font-semibold text-[#FFB020] hover:underline">
                  See all
                </Link>
              </div>
              {alerts.length === 0 ? (
                <p className="text-xs text-[#9A9AB0]">No alerts yet.</p>
              ) : (
                <div className="space-y-3">
                  {alerts.slice(0, 3).map((a) => (
                    <div
                      key={a.id}
                      className="p-3 rounded-2xl bg-[#0B0B14] border border-[#2A2A40] space-y-1"
                    >
                      <p className="text-xs font-semibold text-[#F5F2EA]">{a.heading}</p>
                      <p className="text-[11px] text-[#9A9AB0] line-clamp-2">{a.body}</p>
                      <p className="text-[10px] text-[#9A9AB0]/70">{formatDateTime(a.created_at)}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
