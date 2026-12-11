import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { showService } from '../../services/showService';
import AppShell from '../../shell/AppShell';
import BreadcrumbTrail from '../../shell/BreadcrumbTrail';
import EmptyArena from '../../widgets/EmptyArena';
import ShowRow from '../../widgets/ShowRow';

export default function CrewShows() {
  const [shows, setShows] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    showService
      .listShows({ scope: 'crew', limit: 50 })
      .then((res) => setShows(res.items || []))
      .catch((err) => toast.error(err.message))
      .finally(() => setLoading(false));
  }, []);

  return (
    <AppShell>
      <div className="space-y-6">
        <div>
          <BreadcrumbTrail
            items={[
              { label: 'Overview', to: '/crew/overview' },
              { label: 'My Shows' },
            ]}
          />
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-[#F5F2EA]">
            My Assigned Shows
          </h1>
        </div>

        {loading ? (
          <div className="space-y-3">
            {[1, 2].map((n) => (
              <div key={n} className="h-24 bg-[#171724] rounded-[20px] animate-pulse" />
            ))}
          </div>
        ) : shows.length === 0 ? (
          <EmptyArena
            title="No assigned shows"
            subtitle="Ask Control Room to assign you to a show."
          />
        ) : (
          <div className="space-y-4">
            {shows.map((s) => (
              <ShowRow
                key={s.id}
                show={s}
                onOpen={() => navigate(`/crew/shows/${s.id}`)}
                actions={
                  <>
                    <Link
                      to={`/crew/shows/${s.id}`}
                      className="px-4 py-2 rounded-full bg-[#1F1F30] border border-[#2A2A40] hover:border-[#FFB020] text-xs font-semibold text-[#F5F2EA]"
                    >
                      Details
                    </Link>
                    <Link
                      to={`/crew/shows/${s.id}/guests`}
                      className="px-4 py-2 rounded-full bg-[#1F1F30] border border-[#2A2A40] hover:border-[#FFB020] text-xs font-semibold text-[#F5F2EA]"
                    >
                      Guests
                    </Link>
                    <Link
                      to={`/crew/shows/${s.id}/checkin`}
                      className="px-4 py-2 rounded-full bg-[#FFB020] text-[#0B0B14] text-xs font-bold"
                    >
                      Check-in
                    </Link>
                  </>
                }
              />
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
