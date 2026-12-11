import { useSession } from '../hooks/useSession';
import BottomTabBar from './BottomTabBar';
import IconRail from './IconRail';
import TopBar from './TopBar';

export default function AppShell({ children, showRail = true, showSearch = true }) {
  const { member } = useSession();
  const hasRail = showRail && member;

  return (
    <div className="min-h-screen bg-[#0B0B14] text-[#F5F2EA] flex flex-col">
      <TopBar showSearch={showSearch} />
      <div className="flex flex-1">
        {hasRail && <IconRail role={member.role} />}
        <main className={`flex-1 min-w-0 ${hasRail ? 'pb-24 lg:pb-12' : 'pb-12'}`}>
          <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
            {children}
          </div>
        </main>
      </div>
      {hasRail && <BottomTabBar role={member.role} />}
    </div>
  );
}
