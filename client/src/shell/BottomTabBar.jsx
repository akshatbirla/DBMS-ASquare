import {
  BarChart3,
  CalendarDays,
  CheckSquare,
  Compass,
  Home,
  LayoutGrid,
  Receipt,
  Ticket,
  User,
} from 'lucide-react';
import { NavLink } from 'react-router-dom';

const MOBILE_TABS = {
  guest: [
    { to: '/my/home', label: 'Home', icon: Home },
    { to: '/explore', label: 'Explore', icon: Compass },
    { to: '/my/passes', label: 'Passes', icon: Ticket },
    { to: '/my/account', label: 'Account', icon: User },
  ],
  crew: [
    { to: '/crew/overview', label: 'Overview', icon: LayoutGrid },
    { to: '/crew/shows', label: 'Shows', icon: CalendarDays },
    { to: '/crew/checkin', label: 'Check-in', icon: CheckSquare },
    { to: '/crew/account', label: 'Account', icon: User },
  ],
  admin: [
    { to: '/control/overview', label: 'Overview', icon: LayoutGrid },
    { to: '/control/shows', label: 'Shows', icon: CalendarDays },
    { to: '/control/orders', label: 'Orders', icon: Receipt },
    { to: '/control/insights', label: 'Insights', icon: BarChart3 },
  ],
};

export default function BottomTabBar({ role }) {
  const tabs = MOBILE_TABS[role];
  if (!tabs) return null;

  return (
    <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 h-16 bg-[#0B0B0F]/95 backdrop-blur-md border-t border-white/10 grid grid-cols-4 px-2">
      {tabs.map((tab, idx) => {
        const Icon = tab.icon;
        return (
          <NavLink
            key={`${tab.label}-${idx}`}
            to={tab.to}
            className={({ isActive }) =>
              `flex flex-col items-center justify-center gap-1 text-[11px] font-semibold min-h-[48px] ${
                isActive ? 'text-[#FFB020]' : 'text-[#9A97A3]'
              }`
            }
          >
            <Icon className="w-5 h-5" />
            <span>{tab.label}</span>
          </NavLink>
        );
      })}
    </nav>
  );
}
