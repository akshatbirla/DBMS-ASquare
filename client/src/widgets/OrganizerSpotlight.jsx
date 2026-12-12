import { ArrowRight, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function OrganizerSpotlight({ orgName, slug, bio, logoUrl }) {
  return (
    <div className="rounded-3xl bg-[#15151D] border border-white/10 p-5 flex flex-wrap items-center justify-between gap-4">
      <div className="flex items-center gap-3.5 min-w-0">
        {logoUrl ? (
          <img src={logoUrl} alt={orgName} className="w-12 h-12 rounded-2xl object-cover ring-1 ring-white/10" />
        ) : (
          <div className="w-12 h-12 rounded-2xl bg-[#FFB020]/15 text-[#FFB020] flex items-center justify-center shrink-0">
            <Sparkles className="w-5 h-5" />
          </div>
        )}
        <div className="min-w-0">
          <p className="text-[10px] font-bold uppercase tracking-widest text-[#FFB020]">Presented By</p>
          <p className="font-display text-base font-bold text-[#F5F2EA] truncate">{orgName}</p>
          {bio && <p className="text-xs text-[#9A97A3] truncate max-w-md">{bio}</p>}
        </div>
      </div>
      {slug && (
        <Link
          to={`/organizers/${slug}`}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#0B0B0F] border border-white/10 hover:border-[#FFB020] text-xs font-semibold text-[#F5F2EA] transition-colors"
        >
          View Page <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      )}
    </div>
  );
}
