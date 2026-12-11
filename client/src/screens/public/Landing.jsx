import { ArrowRight, Flame, Sparkles, Ticket } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { BRAND_NAME } from '../../config/brand';
import { insightService } from '../../services/insightService';
import { showService } from '../../services/showService';
import AppShell from '../../shell/AppShell';
import EmptyArena from '../../widgets/EmptyArena';
import PosterCard from '../../widgets/PosterCard';
import SkeletonPoster from '../../widgets/SkeletonPoster';
import TagChip from '../../widgets/TagChip';

export default function Landing() {
  const [shows, setShows] = useState([]);
  const [tags, setTags] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const [showsRes, tagsRes, statsRes] = await Promise.all([
          showService.listShows({ limit: 8, sort: 'day_asc' }),
          showService.listTags(),
          insightService.getPublicStats(),
        ]);
        if (!active) return;
        setShows(showsRes.items || []);
        setTags(tagsRes || []);
        setStats(statsRes);
      } catch (_err) {
        // gracefully render empty state when DB isn't connected yet
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  return (
    <AppShell showRail={false}>
      {/* Hero with single radial amber glow */}
      <section className="hero-amber-glow rounded-[24px] py-10 sm:py-16 px-4 sm:px-8 text-center">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#171724] border border-[#2A2A40] text-xs font-semibold text-[#FFB020] mb-6">
          <Sparkles className="w-3.5 h-3.5" />
          <span>{BRAND_NAME} Campus Festival Season</span>
        </div>

        <h1 className="font-display text-4xl sm:text-6xl lg:text-7xl font-extrabold text-[#F5F2EA] max-w-4xl mx-auto leading-[1.06]">
          Every stage, every beat, one campus pass.
        </h1>

        <p className="text-base sm:text-lg text-[#9A9AB0] max-w-2xl mx-auto mt-5">
          Discover live concerts, 24-hour hackathons, street dance face-offs, and food carnivals across campus. Grab your pass before the gates close.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-4 mt-8">
          <Link
            to="/explore"
            className="px-7 py-4 rounded-full bg-[#FFB020] hover:bg-[#E69E00] text-[#0B0B14] font-bold text-sm inline-flex items-center gap-2 transition-colors min-h-[48px]"
          >
            <span>Explore Shows</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
          <Link
            to="/join"
            className="px-7 py-4 rounded-full bg-[#171724] border border-[#2A2A40] hover:border-[#FFB020] text-[#F5F2EA] font-semibold text-sm transition-colors min-h-[48px] inline-flex items-center"
          >
            Claim Guest Pass
          </Link>
        </div>

        {/* Live SQL stats */}
        {stats && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 max-w-3xl mx-auto mt-10">
            <div className="bg-[#171724]/80 border border-[#2A2A40] rounded-2xl p-4">
              <p className="font-display text-2xl font-bold text-[#F5F2EA]">
                {stats.public_shows}
              </p>
              <p className="text-xs text-[#9A9AB0] mt-1">Live & Upcoming Shows</p>
            </div>
            <div className="bg-[#171724]/80 border border-[#2A2A40] rounded-2xl p-4">
              <p className="font-display text-2xl font-bold text-[#FFB020]">
                {stats.open_for_booking}
              </p>
              <p className="text-xs text-[#9A9AB0] mt-1">Open for Booking</p>
            </div>
            <div className="bg-[#171724]/80 border border-[#2A2A40] rounded-2xl p-4">
              <p className="font-display text-2xl font-bold text-[#F5F2EA]">
                {stats.passes_issued}
              </p>
              <p className="text-xs text-[#9A9AB0] mt-1">Passes Issued</p>
            </div>
            <div className="bg-[#171724]/80 border border-[#2A2A40] rounded-2xl p-4">
              <p className="font-display text-2xl font-bold text-[#F5F2EA]">
                {stats.total_tags}
              </p>
              <p className="text-xs text-[#9A9AB0] mt-1">Arena Categories</p>
            </div>
          </div>
        )}
      </section>

      {/* Tag chips */}
      {tags.length > 0 && (
        <section className="mt-10">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-xl font-bold text-[#F5F2EA]">Browse by Arena</h2>
            <Link to="/explore" className="text-xs font-semibold text-[#FFB020] hover:underline">
              View all
            </Link>
          </div>
          <div className="flex items-center gap-2.5 overflow-x-auto pb-2">
            {tags.map((t) => (
              <TagChip
                key={t.id}
                label={t.tag_name}
                colour={t.tag_colour}
                count={t.show_count}
                onClick={() => navigate(`/explore?tag=${encodeURIComponent(t.tag_name)}`)}
              />
            ))}
          </div>
        </section>
      )}

      {/* Horizontal poster scroll strip */}
      <section className="mt-12">
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-2.5">
            <Flame className="w-5 h-5 text-[#FFB020]" />
            <h2 className="font-display text-2xl font-bold text-[#F5F2EA]">
              On Stage & Coming Up
            </h2>
          </div>
          <Link
            to="/explore"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#FFB020] hover:underline"
          >
            <Ticket className="w-4 h-4" />
            All Posters
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map((i) => (
              <SkeletonPoster key={i} />
            ))}
          </div>
        ) : shows.length === 0 ? (
          <EmptyArena
            title="No shows live yet"
            subtitle="Connect your Festora PostgreSQL database and run seeds.sql to light up the stage."
            actionLabel="Go to Explore"
            onAction={() => navigate('/explore')}
          />
        ) : (
          <div className="flex gap-6 overflow-x-auto pb-4 snap-x">
            {shows.map((show) => (
              <div key={show.id} className="w-[270px] sm:w-[290px] shrink-0 snap-start">
                <PosterCard show={show} />
              </div>
            ))}
          </div>
        )}
      </section>
    </AppShell>
  );
}
