import { ArrowLeft } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { orderService } from '../../services/orderService';
import AppShell from '../../shell/AppShell';
import EmptyArena from '../../widgets/EmptyArena';
import PosterCard from '../../widgets/PosterCard';

export default function OrganizerPage() {
  const { slug } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    orderService
      .getOrganizerBySlug(slug)
      .then(setData)
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) {
    return (
      <AppShell showRail={false}>
        <div className="h-64 bg-[#15151D] rounded-[20px] animate-pulse" />
      </AppShell>
    );
  }

  if (!data) {
    return (
      <AppShell showRail={false}>
        <EmptyArena title="Organizer not found" subtitle="No organizer matches this slug." />
      </AppShell>
    );
  }

  const { organizer, shows } = data;

  return (
    <AppShell showRail={false}>
      <div className="space-y-8">
        <Link
          to="/explore"
          className="inline-flex items-center gap-2 text-xs font-semibold text-[#9A97A3] hover:text-[#FFB020]"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Explore
        </Link>

        <div className="bg-[#15151D] border border-white/10 rounded-[20px] p-7 sm:p-9 flex flex-col sm:flex-row items-start sm:items-center gap-6">
          {organizer.logo_url && (
            <img
              src={organizer.logo_url}
              alt={organizer.org_name}
              className="w-20 h-20 rounded-2xl object-cover border border-white/10 shrink-0"
            />
          )}
          <div>
            <p className="text-xs uppercase tracking-widest text-[#FFB020] font-semibold">
              Organizer Profile
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-extrabold uppercase text-[#F5F2EA] mt-1">
              {organizer.org_name}
            </h1>
            {organizer.bio && (
              <p className="text-sm text-[#9A97A3] mt-2 max-w-2xl">{organizer.bio}</p>
            )}
          </div>
        </div>

        <div>
          <h2 className="font-display text-xl font-bold uppercase text-[#F5F2EA] mb-4">
            Upcoming &amp; Past Shows ({shows.length})
          </h2>
          {shows.length === 0 ? (
            <EmptyArena title="No public shows yet" subtitle="This organizer has no live shows." />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {shows.map((s) => (
                <PosterCard key={s.id} show={s} />
              ))}
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}
