import { Flame } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useDebounce } from '../../hooks/useDebounce';
import { showService } from '../../services/showService';
import AppShell from '../../shell/AppShell';
import EmptyArena from '../../widgets/EmptyArena';
import Pagination from '../../widgets/Pagination';
import PosterCard from '../../widgets/PosterCard';
import SearchPill from '../../widgets/SearchPill';
import SkeletonPoster from '../../widgets/SkeletonPoster';
import TagChip from '../../widgets/TagChip';

export default function Explore() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [q, setQ] = useState(searchParams.get('q') || '');
  const [selectedTag, setSelectedTag] = useState(searchParams.get('tag') || '');
  const [status, setStatus] = useState('');
  const [day, setDay] = useState('');
  const [sort, setSort] = useState('day_asc');
  const [page, setPage] = useState(1);

  const [shows, setShows] = useState([]);
  const [trending, setTrending] = useState([]);
  const [tags, setTags] = useState([]);
  const [pageInfo, setPageInfo] = useState(null);
  const [loading, setLoading] = useState(true);

  const debouncedQ = useDebounce(q, 300);

  useEffect(() => {
    showService
      .listTags()
      .then((res) => setTags(res || []))
      .catch(() => {});
    showService
      .listShows({ limit: 4, sort: 'day_asc', status: 'booking_open' })
      .then((res) => setTrending(res.items || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    showService
      .listShows({
        q: debouncedQ || undefined,
        tag: selectedTag || undefined,
        status: status || undefined,
        day: day || undefined,
        sort,
        page,
        limit: 12,
      })
      .then((res) => {
        if (!active) return;
        setShows(res.items || []);
        setPageInfo(res.pageInfo);
      })
      .catch(() => {
        if (!active) return;
        setShows([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [debouncedQ, selectedTag, status, day, sort, page]);

  const handleTagSelect = (tagName) => {
    const next = selectedTag === tagName ? '' : tagName;
    setSelectedTag(next);
    setPage(1);
    if (next) {
      setSearchParams({ tag: next });
    } else {
      setSearchParams({});
    }
  };

  const resetFilters = () => {
    setQ('');
    setSelectedTag('');
    setStatus('');
    setDay('');
    setSort('day_asc');
    setPage(1);
    setSearchParams({});
  };

  return (
    <AppShell showRail={false}>
      <div className="space-y-8">
        <div>
          <p className="text-xs uppercase tracking-widest text-[#FFB020] font-semibold">
            Poster Wall
          </p>
          <h1 className="font-display text-3xl sm:text-5xl font-extrabold text-[#F5F2EA] mt-1">
            Explore Campus Shows
          </h1>
        </div>

        {/* Trending horizontal row */}
        {trending.length > 0 && !debouncedQ && !selectedTag && (
          <section>
            <div className="flex items-center gap-2 mb-4">
              <Flame className="w-4 h-4 text-[#FF6B4A]" />
              <h2 className="font-display text-lg font-bold text-[#F5F2EA]">Trending now</h2>
            </div>
            <div className="flex gap-5 overflow-x-auto pb-3">
              {trending.map((item) => (
                <div key={item.id} className="w-[240px] shrink-0">
                  <PosterCard show={item} />
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Filter Bar */}
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className="md:col-span-5">
              <SearchPill
                value={q}
                onChange={(val) => {
                  setQ(val);
                  setPage(1);
                }}
              />
            </div>
            <div className="md:col-span-2">
              <input
                type="date"
                value={day}
                onChange={(e) => {
                  setDay(e.target.value);
                  setPage(1);
                }}
                aria-label="Filter by day"
                className="w-full bg-[#171724] border border-[#2A2A40] focus:border-[#FFB020] rounded-full px-4 py-2.5 text-sm text-[#F5F2EA] focus:outline-none"
              />
            </div>
            <div className="md:col-span-3">
              <select
                value={status}
                onChange={(e) => {
                  setStatus(e.target.value);
                  setPage(1);
                }}
                className="w-full bg-[#171724] border border-[#2A2A40] focus:border-[#FFB020] rounded-full px-4 py-2.5 text-sm text-[#F5F2EA] focus:outline-none"
              >
                <option value="">All Public Statuses</option>
                <option value="booking_open">Booking Open</option>
                <option value="live">Live</option>
                <option value="booking_closed">Booking Closed</option>
                <option value="happening">Happening</option>
                <option value="wrapped">Wrapped</option>
              </select>
            </div>
            <div className="md:col-span-2">
              <select
                value={sort}
                onChange={(e) => {
                  setSort(e.target.value);
                  setPage(1);
                }}
                className="w-full bg-[#171724] border border-[#2A2A40] focus:border-[#FFB020] rounded-full px-4 py-2.5 text-sm text-[#F5F2EA] focus:outline-none"
              >
                <option value="day_asc">Soonest First</option>
                <option value="day_desc">Latest First</option>
                <option value="headline">A – Z</option>
              </select>
            </div>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            <TagChip
              label="All"
              active={selectedTag === ''}
              onClick={() => handleTagSelect('')}
            />
            {tags.map((t) => (
              <TagChip
                key={t.id}
                label={t.tag_name}
                colour={t.tag_colour}
                active={selectedTag.toLowerCase() === t.tag_name.toLowerCase()}
                onClick={() => handleTagSelect(t.tag_name)}
              />
            ))}
          </div>
        </div>

        {/* Poster Grid */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
              <SkeletonPoster key={n} />
            ))}
          </div>
        ) : shows.length === 0 ? (
          <EmptyArena
            title="No shows match those filters"
            subtitle="Try clearing your search or switching to another arena tag."
            actionLabel="Reset Filters"
            onAction={resetFilters}
          />
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {shows.map((show) => (
                <PosterCard key={show.id} show={show} />
              ))}
            </div>
            <Pagination pageInfo={pageInfo} onPageChange={setPage} />
          </>
        )}
      </div>
    </AppShell>
  );
}
