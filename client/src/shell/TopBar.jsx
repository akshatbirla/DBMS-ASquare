import { Bell, Compass, LogOut, Sparkles, Ticket } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { BRAND_NAME } from '../config/brand';
import { useSession } from '../hooks/useSession';
import { roleDisplayName, roleHomePath } from '../utils/formatDay';
import SearchPill from '../widgets/SearchPill';

const ROLE_SWITCH_OPTIONS = [
  { id: 'public', label: 'Public', path: '/' },
  { id: 'guest', label: 'Guest', path: '/my/home' },
  { id: 'crew', label: 'Crew Lead', path: '/crew/overview' },
  { id: 'admin', label: 'Control Room (Admin)', path: '/control/overview' },
];

export default function TopBar({ showSearch = true }) {
  const { member, unreadAlerts, clearSession, switchRole } = useSession();
  const [searchText, setSearchText] = useState('');
  const [switching, setSwitching] = useState(false);
  const navigate = useNavigate();

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (searchText.trim()) {
      navigate(`/explore?q=${encodeURIComponent(searchText.trim())}`);
    } else {
      navigate('/explore');
    }
  };

  const handleSignOut = async () => {
    await clearSession();
    navigate('/');
  };

  const handleRoleSwitch = async (opt) => {
    setSwitching(true);
    try {
      await switchRole(opt.id);
      toast.success(`Switched to ${opt.label}`);
      navigate(opt.path);
    } finally {
      setSwitching(false);
    }
  };

  const activeRole = member?.role || 'public';

  return (
    <header className="sticky top-0 z-30 bg-[#0B0B0F]/95 backdrop-blur-md border-b border-white/10">
      {/* Quick Role Switcher Scroll Bar */}
      <div className="border-b border-white/10 bg-[#15151D]/90 px-4 sm:px-6 py-2 flex items-center gap-2 overflow-x-auto">
        <span className="text-[11px] font-bold uppercase tracking-wider text-[#9A97A3] shrink-0 mr-1">
          Quick Switch:
        </span>
        {ROLE_SWITCH_OPTIONS.map((opt) => {
          const active = activeRole === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              disabled={switching}
              onClick={() => handleRoleSwitch(opt)}
              className={`px-3.5 py-1 rounded-full text-xs font-bold whitespace-nowrap shrink-0 transition-colors border ${
                active
                  ? 'bg-[#FFB020] text-[#0B0B0F] border-[#FFB020]'
                  : 'bg-[#0B0B0F] text-[#F5F2EA] border-white/10 hover:border-[#FFB020]/60'
              }`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>

      {/* Main Top Bar */}
      <div className="h-16 px-4 sm:px-6 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 shrink-0">
          <Link to="/" className="flex items-center gap-2.5 group">
            <span className="w-9 h-9 rounded-full bg-[#FFB020] text-[#0B0B0F] flex items-center justify-center font-display font-extrabold text-base">
              <Sparkles className="w-4 h-4" />
            </span>
            <span className="font-display text-lg font-extrabold tracking-tight text-[#F5F2EA] group-hover:text-[#FFB020] transition-colors uppercase">
              {BRAND_NAME}
            </span>
          </Link>
          <Link
            to="/explore"
            className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold text-[#9A97A3] hover:text-[#F5F2EA] hover:bg-[#15151D] transition-colors"
          >
            <Compass className="w-3.5 h-3.5 text-[#FFB020]" />
            Explore
          </Link>
          {member?.role === 'guest' && (
            <Link
              to="/my/passes"
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold text-[#9A97A3] hover:text-[#F5F2EA] hover:bg-[#15151D] transition-colors"
            >
              <Ticket className="w-3.5 h-3.5 text-[#FFB020]" />
              My Passes
            </Link>
          )}
        </div>

        {showSearch && (
          <form onSubmit={handleSearchSubmit} className="hidden md:block flex-1 max-w-md">
            <SearchPill
              value={searchText}
              onChange={setSearchText}
              placeholder="Search shows, venues, tags..."
            />
          </form>
        )}

        <div className="flex items-center gap-2.5 shrink-0">
          {member ? (
            <>
              {member.role === 'guest' && (
                <Link
                  to="/my/alerts"
                  aria-label="Alerts"
                  className="relative w-10 h-10 rounded-full bg-[#15151D] border border-white/10 hover:border-[#FFB020] flex items-center justify-center text-[#F5F2EA]"
                >
                  <Bell className="w-4 h-4" />
                  {unreadAlerts > 0 && (
                    <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#FF5A5F] text-[#0B0B0F] text-[10px] font-bold flex items-center justify-center">
                      {unreadAlerts}
                    </span>
                  )}
                </Link>
              )}

              <Link
                to={roleHomePath(member.role)}
                className="flex items-center gap-2.5 pl-1.5 pr-3.5 py-1.5 rounded-full bg-[#15151D] border border-white/10 hover:border-[#FFB020] transition-colors"
              >
                <span className="w-7 h-7 rounded-full bg-[#FFB020] text-[#0B0B0F] font-display font-bold text-xs flex items-center justify-center">
                  {member.display_name?.charAt(0).toUpperCase() || 'F'}
                </span>
                <div className="hidden sm:block text-left leading-tight">
                  <p className="text-xs font-semibold text-[#F5F2EA] max-w-[110px] truncate">
                    {member.display_name}
                  </p>
                  <p className="text-[10px] text-[#FFB020]">{roleDisplayName(member.role)}</p>
                </div>
              </Link>

              <button
                type="button"
                onClick={handleSignOut}
                title="Sign out"
                aria-label="Sign out"
                className="w-10 h-10 rounded-full bg-[#15151D] border border-white/10 hover:border-[#FF5A5F] hover:text-[#FF5A5F] flex items-center justify-center text-[#9A97A3] transition-colors"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </>
          ) : (
            <>
              <Link
                to="/signin"
                className="px-4 py-2 rounded-full text-xs sm:text-sm font-semibold text-[#F5F2EA] hover:bg-[#15151D] transition-colors"
              >
                Sign In
              </Link>
              <Link
                to="/join"
                className="px-4 py-2 rounded-full bg-[#FFB020] hover:bg-[#E69E00] text-[#0B0B0F] text-xs sm:text-sm font-bold transition-colors"
              >
                Join
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
