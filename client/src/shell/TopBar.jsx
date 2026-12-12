import { Bell, Check, ChevronDown, Compass, LogOut, Ticket } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { useSession } from '../hooks/useSession';
import { roleDisplayName, roleHomePath } from '../utils/formatDay';
import FestoraLogo from '../widgets/FestoraLogo';
import SearchPill from '../widgets/SearchPill';

const ROLE_SWITCH_OPTIONS = [
  { id: 'public', label: 'Public', subtitle: 'Browse shows', path: '/' },
  { id: 'guest', label: 'Guest', subtitle: 'My passes & orders', path: '/my/home' },
  { id: 'crew', label: 'Crew Lead', subtitle: 'Assigned shows & check-in', path: '/crew/overview' },
  { id: 'admin', label: 'Control Room', subtitle: 'Full admin access', path: '/control/overview' },
];

export default function TopBar({ showSearch = true }) {
  const { member, unreadAlerts, clearSession, switchRole } = useSession();
  const [searchText, setSearchText] = useState('');
  const [switching, setSwitching] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    const onOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false);
    };
    const onEsc = (e) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    window.addEventListener('keydown', onEsc);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      window.removeEventListener('keydown', onEsc);
    };
  }, []);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (searchText.trim()) {
      navigate(`/explore?q=${encodeURIComponent(searchText.trim())}`);
    } else {
      navigate('/explore');
    }
  };

  const handleSignOut = async () => {
    setMenuOpen(false);
    await clearSession();
    navigate('/');
  };

  const handleRoleSwitch = async (opt) => {
    setMenuOpen(false);
    setSwitching(true);
    try {
      await switchRole(opt.id);
      toast.success(`Switched to ${opt.label}`, { duration: 2000 });
      navigate(opt.path);
    } finally {
      setSwitching(false);
    }
  };

  const activeRole = member?.role || 'public';

  return (
    <header className="sticky top-0 z-30 bg-[#0B0B0F]/95 backdrop-blur-md border-b border-white/10">
      <div className="h-16 px-4 sm:px-6 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 shrink-0">
          <Link to="/" className="flex items-center">
            <FestoraLogo size="md" />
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
          {member?.role === 'guest' && (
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

          {/* Top-right Quick Switch Dropdown */}
          <div className="relative" ref={menuRef}>
            <button
              type="button"
              disabled={switching}
              onClick={() => setMenuOpen((prev) => !prev)}
              className="flex items-center gap-2.5 pl-1.5 pr-3 py-1.5 rounded-full bg-[#15151D] border border-white/10 hover:border-[#FFB020] transition-colors"
            >
              <span className="w-7 h-7 rounded-full bg-[#FFB020] text-[#0B0B0F] font-display font-bold text-xs flex items-center justify-center">
                {member?.display_name?.charAt(0).toUpperCase() || 'P'}
              </span>
              <div className="hidden sm:block text-left leading-tight">
                <p className="text-xs font-semibold text-[#F5F2EA] max-w-[120px] truncate">
                  {member?.display_name || 'Public View'}
                </p>
                <p className="text-[10px] text-[#FFB020]">
                  {member ? roleDisplayName(member.role) : 'Switch Role'}
                </p>
              </div>
              <ChevronDown
                className={`w-3.5 h-3.5 text-[#9A97A3] transition-transform duration-200 ${
                  menuOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {menuOpen && (
              <div className="absolute right-0 mt-2 w-64 rounded-2xl bg-[#15151D] border border-white/10 shadow-2xl overflow-hidden z-50">
                <div className="px-3.5 py-2.5 border-b border-white/10">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#9A97A3]">
                    Quick Switch Role
                  </p>
                </div>

                <div className="p-1.5 space-y-1">
                  {ROLE_SWITCH_OPTIONS.map((opt) => {
                    const active = activeRole === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        disabled={switching}
                        onClick={() => handleRoleSwitch(opt)}
                        className={`w-full px-3 py-2 rounded-xl flex items-center justify-between gap-2 text-left transition-colors ${
                          active
                            ? 'bg-[#FFB020]/15 text-[#FFB020]'
                            : 'text-[#F5F2EA] hover:bg-white/5'
                        }`}
                      >
                        <div>
                          <p className="text-xs font-semibold">{opt.label}</p>
                          <p className="text-[10px] text-[#9A97A3]">{opt.subtitle}</p>
                        </div>
                        {active && <Check className="w-4 h-4 text-[#FFB020] shrink-0" />}
                      </button>
                    );
                  })}
                </div>

                <div className="border-t border-white/10 p-1.5 flex items-center gap-1.5">
                  {member ? (
                    <>
                      <Link
                        to={roleHomePath(member.role)}
                        onClick={() => setMenuOpen(false)}
                        className="flex-1 text-center px-3 py-2 rounded-xl text-xs font-semibold text-[#F5F2EA] bg-[#0B0B0F] hover:bg-white/10 transition-colors"
                      >
                        Dashboard
                      </Link>
                      <button
                        type="button"
                        onClick={handleSignOut}
                        className="px-3 py-2 rounded-xl text-xs font-semibold text-[#FF5A5F] hover:bg-[#FF5A5F]/10 inline-flex items-center gap-1 transition-colors"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        Sign Out
                      </button>
                    </>
                  ) : (
                    <>
                      <Link
                        to="/signin"
                        onClick={() => setMenuOpen(false)}
                        className="flex-1 text-center px-3 py-2 rounded-xl text-xs font-semibold text-[#F5F2EA] bg-[#0B0B0F] hover:bg-white/10 transition-colors"
                      >
                        Sign In
                      </Link>
                      <Link
                        to="/join"
                        onClick={() => setMenuOpen(false)}
                        className="flex-1 text-center px-3 py-2 rounded-xl text-xs font-bold bg-[#FFB020] text-[#0B0B0F] hover:bg-[#E69E00] transition-colors"
                      >
                        Join
                      </Link>
                    </>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
