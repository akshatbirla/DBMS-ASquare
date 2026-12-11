import { Compass } from 'lucide-react';
import { Link } from 'react-router-dom';
import AppShell from '../../shell/AppShell';

export default function Missing() {
  return (
    <AppShell showRail={false} showSearch={false}>
      <div className="max-w-lg mx-auto py-16 text-center">
        <div className="bg-[#171724] border border-[#2A2A40] rounded-[20px] p-10 shadow-deep">
          <div className="w-14 h-14 rounded-full bg-[#1F1F30] border border-[#2A2A40] text-[#FFB020] flex items-center justify-center mx-auto mb-5">
            <Compass className="w-7 h-7" />
          </div>
          <h1 className="font-display text-4xl font-extrabold text-[#F5F2EA]">404</h1>
          <p className="text-sm text-[#9A9AB0] mt-2">
            We couldn&apos;t find that stage or route on Festora.
          </p>
          <Link
            to="/"
            className="mt-7 inline-flex items-center justify-center px-7 py-3.5 rounded-full bg-[#FFB020] hover:bg-[#E69E00] text-[#0B0B14] font-bold text-sm min-h-[48px]"
          >
            Back to Landing
          </Link>
        </div>
      </div>
    </AppShell>
  );
}
