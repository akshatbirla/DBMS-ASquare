import {
  BarChart3,
  Bell,
  CalendarDays,
  CheckSquare,
  ChevronRight,
  Compass,
  Home,
  LayoutGrid,
  MapPin,
  PlusCircle,
  Receipt,
  Settings,
  Tag,
  Ticket,
  User,
  Users,
} from 'lucide-react';
import { useState } from 'react';
import { NavLink } from 'react-router-dom';

const NAV_BY_ROLE = {
  admin: [
    { to: '/control/overview', label: 'Overview', icon: LayoutGrid },
    { to: '/control/shows', label: 'Shows', icon: CalendarDays },
    { to: '/control/shows/new', label: 'New Show', icon: PlusCircle },
    { to: '/control/venues', label: 'Venues', icon: MapPin },
    { to: '/control/tags', label: 'Tags', icon: Tag },
    { to: '/control/tickets', label: 'Tickets & Promos', icon: Ticket },
    { to: '/control/orders', label: 'Orders', icon: Receipt },
    { to: '/control/bookings', label: 'Bookings', icon: Users },
    { to: '/control/people', label: 'People', icon: User },
    { to: '/control/checkin', label: 'Check-in', icon: CheckSquare },
    { to: '/control/insights', label: 'Insights', icon: BarChart3 },
    { to: '/control/preferences', label: 'Preferences', icon: Settings },
  ],
  crew: [
    { to: '/crew/overview', label: 'Overview', icon: LayoutGrid },
    { to: '/crew/shows', label: 'My Shows', icon: CalendarDays },
    { to: '/crew/guests', label: 'Guests', icon: Users },
    { to: '/crew/checkin', label: 'Check-in', icon: CheckSquare },
    { to: '/crew/account', label: 'Account', icon: User },
  ],
  guest: [
    { to: '/my/home', label: 'Home', icon: Home },
    { to: '/explore', label: 'Explore', icon: Compass },
    { to: '/my/passes', label: 'My Passes', icon: Ticket },
    { to: '/my/orders', label: 'My Orders', icon: Receipt },
    { to: '/my/alerts', label: 'Alerts', icon: Bell },
    { to: '/my/account', label: 'Account', icon: User },
  ],
};

const SIDEBAR_STORAGE_KEY = 'festora_sidebar_expanded';

export default function IconRail({ role }) {
  const [expanded, setExpanded] = useState(() => {
    try {
      return localStorage.getItem(SIDEBAR_STORAGE_KEY) === 'true';
    } catch {
      return false;
    }
  });

  const toggleExpanded = () => {
    setExpanded((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(SIDEBAR_STORAGE_KEY, String(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };
  const items = NAV_BY_ROLE[role] || [];
  if (items.length === 0) return null;

  return (
    <aside
      className={`hidden lg:flex flex-col shrink-0 bg-[#0B0B0F] border-r border-white/10 py-3 px-3 gap-1.5 sticky top-[105px] h-[calc(100vh-105px)] transition-[width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-[width] overflow-x-hidden ${
        expanded ? 'w-[232px]' : 'w-[64px]'
      }`}
    >
      <div className="flex items-center justify-end mb-1 pr-0.5">
        <button
          type="button"
          onClick={toggleExpanded}
          title={expanded ? 'Collapse sidebar' : 'Expand sidebar'}
          aria-label={expanded ? 'Collapse sidebar' : 'Expand sidebar'}
          className="w-9 h-9 rounded-xl bg-[#15151D] border border-white/10 hover:border-[#FFB020] text-[#9A97A3] hover:text-[#FFB020] flex items-center justify-center transition-colors duration-200 shrink-0"
        >
          <ChevronRight
            className={`w-4 h-4 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
              expanded ? 'rotate-180' : 'rotate-0'
            }`}
          />
        </button>
      </div>

      <nav className="flex-1 flex flex-col gap-1.5 overflow-y-auto overflow-x-hidden">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to.endsWith('overview') || item.to.endsWith('shows')}
              title={!expanded ? item.label : undefined}
              aria-label={item.label}
              className={({ isActive }) =>
                `group relative h-10 rounded-2xl flex items-center overflow-hidden transition-colors duration-200 shrink-0 ${
                  isActive
                    ? 'bg-[#FFB020] text-[#0B0B0F] font-bold shadow-sm'
                    : 'text-[#9A97A3] hover:text-[#F5F2EA] hover:bg-[#15151D]'
                }`
              }
            >
              <span className="w-10 h-10 flex items-center justify-center shrink-0">
                <Icon className="w-4 h-4 transition-transform duration-200 group-hover:scale-110" />
              </span>
              <span
                className={`text-xs font-semibold whitespace-nowrap overflow-hidden transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  expanded
                    ? 'opacity-100 translate-x-0 max-w-[160px] pr-3'
                    : 'opacity-0 -translate-x-2 max-w-0 pr-0 pointer-events-none'
                }`}
              >
                {item.label}
              </span>
            </NavLink>
          );
        })}
      </nav>
    </aside>
  );
}
