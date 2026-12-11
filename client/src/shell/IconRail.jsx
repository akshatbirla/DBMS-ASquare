import {
  BarChart3,
  Bell,
  CalendarDays,
  CheckSquare,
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

export default function IconRail({ role }) {
  const items = NAV_BY_ROLE[role] || [];
  if (items.length === 0) return null;

  return (
    <aside className="hidden lg:flex flex-col items-center w-16 shrink-0 bg-[#0B0B0F] border-r border-white/10 py-4 gap-1.5 sticky top-16 h-[calc(100vh-4rem)] overflow-y-auto">
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to.endsWith('overview') || item.to.endsWith('shows')}
            title={item.label}
            aria-label={item.label}
            className={({ isActive }) =>
              `group relative w-10 h-10 rounded-2xl flex items-center justify-center transition-colors shrink-0 ${
                isActive
                  ? 'bg-[#FFB020] text-[#0B0B0F]'
                  : 'text-[#9A97A3] hover:text-[#F5F2EA] hover:bg-[#15151D]'
              }`
            }
          >
            <Icon className="w-4 h-4" />
            <span className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity absolute left-14 px-2.5 py-1 rounded-lg bg-[#1D1D28] border border-white/10 text-xs font-semibold text-[#F5F2EA] whitespace-nowrap shadow-deep z-40">
              {item.label}
            </span>
          </NavLink>
        );
      })}
    </aside>
  );
}
