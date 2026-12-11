import { ShieldAlert } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useSession } from '../../hooks/useSession';
import AppShell from '../../shell/AppShell';
import { roleHomePath } from '../../utils/formatDay';

export default function Denied() {
  const { member } = useSession();
  const backPath = member ? roleHomePath(member.role) : '/';

  return (
    <AppShell showRail={false} showSearch={false}>
      <div className="max-w-lg mx-auto py-16 text-center">
        <div className="bg-[#171724] border border-[#2A2A40] rounded-[20px] p-10 shadow-deep">
          <div className="w-14 h-14 rounded-full bg-[#F87171]/15 border border-[#F87171]/40 text-[#F87171] flex items-center justify-center mx-auto mb-5">
            <ShieldAlert className="w-7 h-7" />
          </div>
          <h1 className="font-display text-3xl font-bold text-[#F5F2EA]">
            This arena is not for you
          </h1>
          <p className="text-sm text-[#9A9AB0] mt-3">
            Your current role does not have access to this screen.
          </p>
          <Link
            to={backPath}
            className="mt-7 inline-flex items-center justify-center px-7 py-3.5 rounded-full bg-[#FFB020] hover:bg-[#E69E00] text-[#0B0B14] font-bold text-sm min-h-[48px]"
          >
            Back to My Home
          </Link>
        </div>
      </div>
    </AppShell>
  );
}
