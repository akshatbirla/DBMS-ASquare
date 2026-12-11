import {
  ArrowLeft,
  Calendar,
  ExternalLink,
  MapPin,
  Sparkles,
  Tag,
  Ticket,
  Users,
  Video,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { useSession } from '../../hooks/useSession';
import { bookingService } from '../../services/bookingService';
import { orderService } from '../../services/orderService';
import { showService } from '../../services/showService';
import AppShell from '../../shell/AppShell';
import { formatDateTime, formatShowDay } from '../../utils/formatDay';
import { formatMoney } from '../../utils/money';
import AddonRow from '../../widgets/AddonRow';
import EmptyArena from '../../widgets/EmptyArena';
import LineupList from '../../widgets/LineupList';
import ScheduleList from '../../widgets/ScheduleList';
import SeatMeter from '../../widgets/SeatMeter';
import StatusPill from '../../widgets/StatusPill';
import TicketTierCard from '../../widgets/TicketTierCard';

export default function ShowPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { member } = useSession();

  const [show, setShow] = useState(null);
  const [loading, setLoading] = useState(true);
  const [imgError, setImgError] = useState(false);

  const [ticketQty, setTicketQty] = useState({});
  const [donations, setDonations] = useState({});
  const [addonQty, setAddonQty] = useState({});
  const [selectedDateId, setSelectedDateId] = useState('');

  const [promoInput, setPromoInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState(null);
  const [unlockedTickets, setUnlockedTickets] = useState([]);
  const [promoBusy, setPromoBusy] = useState(false);
  const [waitlistBusy, setWaitlistBusy] = useState(false);

  const loadShow = useCallback(async () => {
    setLoading(true);
    try {
      const data = await showService.getShow(id);
      setShow(data);
      if (data.dates?.length > 0) {
        setSelectedDateId(data.dates[0].id);
      }
    } catch (_err) {
      setShow(null);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadShow();
  }, [loadShow]);

  const allTickets = useMemo(() => {
    const base = show?.ticket_types || [];
    const merged = [...base];
    for (const ut of unlockedTickets) {
      if (!merged.some((t) => t.id === ut.id)) {
        merged.push(ut);
      }
    }
    return merged;
  }, [show, unlockedTickets]);

  const totalSelectedTickets = useMemo(
    () => Object.values(ticketQty).reduce((acc, q) => acc + Number(q || 0), 0),
    [ticketQty]
  );

  const estimatedTotal = useMemo(() => {
    let sub = 0;
    for (const t of allTickets) {
      const q = Number(ticketQty[t.id] || 0);
      if (q > 0) {
        const price =
          t.ticket_kind === 'donation'
            ? Number(donations[t.id] ?? t.price)
            : Number(t.price);
        sub += price * q;
      }
    }
    for (const a of show?.addons || []) {
      const q = Number(addonQty[a.id] || 0);
      if (q > 0) sub += Number(a.addon_price) * q;
    }
    if (appliedPromo) {
      const disc =
        appliedPromo.discount_kind === 'percent'
          ? (sub * Number(appliedPromo.discount_value)) / 100
          : Math.min(sub, Number(appliedPromo.discount_value));
      sub = Math.max(sub - disc, 0);
    }
    return sub;
  }, [allTickets, ticketQty, donations, show, addonQty, appliedPromo]);

  const handleApplyPromo = async (e) => {
    e.preventDefault();
    if (!promoInput.trim()) return;
    setPromoBusy(true);
    try {
      const res = await orderService.validatePromo(promoInput.trim(), id);
      setAppliedPromo(res);
      if (res.unlockedTickets?.length > 0) {
        setUnlockedTickets(res.unlockedTickets);
        toast.success(`Promo applied + unlocked ${res.unlockedTickets.length} hidden ticket(s)!`);
      } else {
        toast.success(`Promo ${res.code} applied!`);
      }
    } catch (err) {
      setAppliedPromo(null);
      setUnlockedTickets([]);
      toast.error(err.message);
    } finally {
      setPromoBusy(false);
    }
  };

  const handleGetPasses = () => {
    if (!member) {
      navigate(`/signin?next=/show/${id}`);
      return;
    }
    if (member.role !== 'guest') {
      toast.error('Switch to a Guest account to complete checkout');
      return;
    }
    if (totalSelectedTickets === 0) {
      toast.error('Select at least one ticket tier');
      return;
    }

    const items = allTickets
      .filter((t) => Number(ticketQty[t.id] || 0) > 0)
      .map((t) => ({
        ticket_type_id: t.id,
        ticket_name: t.ticket_name,
        ticket_kind: t.ticket_kind,
        unit_price:
          t.ticket_kind === 'donation'
            ? Number(donations[t.id] ?? t.price)
            : Number(t.price),
        quantity: Number(ticketQty[t.id]),
        donation_amount:
          t.ticket_kind === 'donation' ? Number(donations[t.id] ?? t.price) : null,
      }));

    const addons = (show?.addons || [])
      .filter((a) => Number(addonQty[a.id] || 0) > 0)
      .map((a) => ({
        addon_id: a.id,
        addon_name: a.addon_name,
        unit_price: Number(a.addon_price),
        quantity: Number(addonQty[a.id]),
      }));

    navigate(`/checkout/${id}`, {
      state: {
        items,
        addons,
        showDateId: selectedDateId || null,
        promo: appliedPromo,
      },
    });
  };

  const handleJoinWaitlist = async () => {
    if (!member) {
      navigate(`/signin?next=/show/${id}`);
      return;
    }
    setWaitlistBusy(true);
    try {
      await bookingService.joinWaitlist(id);
      toast.success('Added to waitlist! We will alert you if a seat opens.');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setWaitlistBusy(false);
    }
  };

  if (loading) {
    return (
      <AppShell showRail={false}>
        <div className="h-96 bg-[#15151D] border border-white/10 rounded-[20px] animate-pulse" />
      </AppShell>
    );
  }

  if (!show) {
    return (
      <AppShell showRail={false}>
        <EmptyArena
          title="Show not found"
          subtitle="This show may be a draft or called off."
          actionLabel="Back to Explore"
          onAction={() => navigate('/explore')}
        />
      </AppShell>
    );
  }

  const cutoffPassed = new Date() > new Date(show.booking_cutoff);
  const soldOut = Number(show.free_seats) <= 0;
  const isOpen = ['live', 'booking_open'].includes(show.show_status);
  const bookingDisabled = !isOpen || cutoffPassed || soldOut;

  return (
    <AppShell showRail={false}>
      <div className="space-y-8 pb-24 lg:pb-8">
        <Link
          to="/explore"
          className="inline-flex items-center gap-2 text-xs font-semibold text-[#9A97A3] hover:text-[#FFB020]"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Explore
        </Link>

        {/* Full-Width Poster Hero */}
        <div className="relative rounded-[20px] overflow-hidden border border-white/10 bg-[#15151D] min-h-[280px] sm:min-h-[360px] flex items-end">
          {show.poster_url && !imgError && (
            <img
              src={show.poster_url}
              alt={show.headline}
              onError={() => setImgError(true)}
              className="absolute inset-0 w-full h-full object-cover opacity-50"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-[#0B0B0F] via-[#0B0B0F]/75 to-transparent" />
          <div className="relative z-10 p-6 sm:p-10 w-full space-y-4">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="px-3.5 py-1 rounded-full text-xs font-semibold bg-[#0B0B0F]/80 border border-white/15 text-[#F5F2EA]">
                {show.tag_name}
              </span>
              <StatusPill status={show.show_status} />
              {show.is_online && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#2DD4BF]/15 text-[#2DD4BF] border border-[#2DD4BF]/40">
                  <Video className="w-3.5 h-3.5" />
                  Online Stage
                </span>
              )}
            </div>

            <h1 className="font-display text-3xl sm:text-5xl lg:text-6xl font-extrabold uppercase text-[#F5F2EA]">
              {show.headline}
            </h1>

            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-[#9A97A3]">
              {show.show_day && (
                <span className="inline-flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-[#FFB020]" />
                  {formatShowDay(show.show_day)}
                </span>
              )}
              <span className="inline-flex items-center gap-2">
                <MapPin className="w-4 h-4 text-[#FFB020]" />
                {show.place}
              </span>
              <span className="inline-flex items-center gap-2">
                <Ticket className="w-4 h-4 text-[#FFB020]" />
                Cutoff: {formatDateTime(show.booking_cutoff)}
              </span>
            </div>
          </div>
        </div>

        {/* Two-Column Hi.Events Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: About, Lineup, Schedule, Venue, Organizer */}
          <div className="lg:col-span-7 space-y-6">
            <div className="bg-[#15151D] border border-white/10 rounded-[20px] p-6 space-y-3">
              <h2 className="font-display text-lg font-bold uppercase text-[#F5F2EA]">
                About This Show
              </h2>
              <p className="text-sm sm:text-base text-[#9A97A3] leading-relaxed">
                {show.details}
              </p>
              <div className="pt-3">
                <SeatMeter freeSeats={show.free_seats} seatLimit={show.seat_limit} />
              </div>
            </div>

            <LineupList lineup={show.lineup} />
            <ScheduleList dates={show.dates} scheduleNote={show.schedule_note} />

            {/* Venue Block */}
            <div className="bg-[#15151D] border border-white/10 rounded-[20px] p-6 space-y-2">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#FFB020]">
                <MapPin className="w-4 h-4" />
                <span>Venue</span>
              </div>
              <p className="font-display text-lg font-bold text-[#F5F2EA]">
                {show.venue_name || show.place}
              </p>
              {show.venue_address && (
                <p className="text-sm text-[#9A97A3]">
                  {show.venue_address}
                  {show.venue_city ? `, ${show.venue_city}` : ''}
                </p>
              )}
              {show.is_online && show.meeting_link && (
                <a
                  href={show.meeting_link}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2DD4BF] hover:underline pt-1"
                >
                  <span>Online Stage Link</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </div>

            {/* Organizer Card */}
            {show.org_name && (
              <Link
                to={`/organizer/${show.organizer_slug}`}
                className="block bg-[#15151D] border border-white/10 hover:border-[#FFB020] rounded-[20px] p-6 transition-colors"
              >
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-xs uppercase tracking-wider text-[#FFB020] font-semibold">
                      Presented By
                    </p>
                    <p className="font-display text-xl font-bold text-[#F5F2EA] mt-1">
                      {show.org_name}
                    </p>
                    {show.organizer_bio && (
                      <p className="text-xs text-[#9A97A3] mt-1 line-clamp-2">
                        {show.organizer_bio}
                      </p>
                    )}
                  </div>
                  <span className="text-xs font-semibold text-[#FFB020] shrink-0">
                    View Shows →
                  </span>
                </div>
              </Link>
            )}

            {show.crew?.length > 0 && (
              <div className="bg-[#15151D] border border-white/10 rounded-[20px] p-6 space-y-3">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#9A97A3]">
                  <Users className="w-4 h-4 text-[#FFB020]" />
                  <span>On-Ground Crew Leads</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {show.crew.map((c) => (
                    <span
                      key={c.id}
                      className="px-3.5 py-1.5 rounded-full bg-[#0B0B0F] border border-white/10 text-xs font-medium text-[#F5F2EA]"
                    >
                      {c.display_name}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Right Column: Sticky Ticket Panel */}
          <aside className="lg:col-span-5 lg:sticky lg:top-24 bg-[#15151D] border border-white/10 rounded-[20px] p-6 space-y-5 shadow-deep">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-bold uppercase text-[#F5F2EA]">
                Select Passes
              </h2>
              <span className="text-xs font-mono text-[#FFB020]">
                {show.free_seats} seats left
              </span>
            </div>

            {show.dates?.length > 1 && (
              <div>
                <label className="block text-xs font-semibold text-[#9A97A3] mb-1.5">
                  Select Show Date
                </label>
                <select
                  value={selectedDateId}
                  onChange={(e) => setSelectedDateId(e.target.value)}
                  className="w-full bg-[#0B0B0F] border border-white/10 rounded-full px-4 py-2.5 text-xs text-[#F5F2EA]"
                >
                  {show.dates.map((d) => (
                    <option key={d.id} value={d.id}>
                      {formatShowDay(d.show_day)} ({String(d.gates_open).slice(0, 5)})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="space-y-3">
              {allTickets.map((t) => (
                <TicketTierCard
                  key={t.id}
                  ticket={t}
                  quantity={ticketQty[t.id] || 0}
                  donationAmount={donations[t.id]}
                  disabled={!isOpen || cutoffPassed}
                  onQuantityChange={(tid, qty) =>
                    setTicketQty((prev) => ({ ...prev, [tid]: qty }))
                  }
                  onDonationChange={(tid, val) =>
                    setDonations((prev) => ({ ...prev, [tid]: val }))
                  }
                />
              ))}
            </div>

            {show.addons?.length > 0 && (
              <div className="space-y-2.5 pt-2 border-t border-white/10">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#9A97A3]">
                  Optional Add-ons
                </p>
                {show.addons.map((a) => (
                  <AddonRow
                    key={a.id}
                    addon={a}
                    quantity={addonQty[a.id] || 0}
                    onChange={(aid, qty) => setAddonQty((prev) => ({ ...prev, [aid]: qty }))}
                  />
                ))}
              </div>
            )}

            {/* Promo Code Box */}
            <form onSubmit={handleApplyPromo} className="pt-2 border-t border-white/10 space-y-2">
              <label className="flex items-center gap-1.5 text-xs font-semibold text-[#9A97A3]">
                <Tag className="w-3.5 h-3.5 text-[#FFB020]" />
                <span>Have a Promo / Unlock Code?</span>
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={promoInput}
                  onChange={(e) => setPromoInput(e.target.value)}
                  placeholder="FEST10, STUDENT50, VIPACCESS"
                  className="flex-1 bg-[#0B0B0F] border border-white/10 focus:border-[#FFB020] rounded-full px-4 py-2.5 text-xs font-mono uppercase text-[#F5F2EA] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={promoBusy}
                  className="px-5 py-2.5 rounded-full bg-[#1D1D28] border border-white/15 hover:border-[#FFB020] text-xs font-bold text-[#F5F2EA]"
                >
                  {promoBusy ? '...' : 'Apply'}
                </button>
              </div>
              {appliedPromo && (
                <p className="text-xs text-[#2DD4BF] flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>
                    {appliedPromo.code} applied (
                    {appliedPromo.discount_kind === 'percent'
                      ? `${appliedPromo.discount_value}% off`
                      : `₹${appliedPromo.discount_value} off`}
                    )
                  </span>
                </p>
              )}
            </form>

            {/* Primary CTA */}
            {soldOut && isOpen && !cutoffPassed ? (
              <button
                type="button"
                disabled={waitlistBusy}
                onClick={handleJoinWaitlist}
                className="w-full py-3.5 rounded-full bg-[#1D1D28] border border-[#FFB020] text-[#FFB020] font-bold text-sm min-h-[48px]"
              >
                {waitlistBusy ? 'Joining...' : 'Sold Out — Join Waitlist'}
              </button>
            ) : bookingDisabled ? (
              <button
                type="button"
                disabled
                title="Booking is currently closed"
                className="w-full py-3.5 rounded-full bg-[#1D1D28] border border-white/10 text-[#9A97A3] font-semibold text-sm min-h-[48px] cursor-not-allowed"
              >
                {show.show_status === 'called_off' ? 'Show Called Off' : 'Booking Closed'}
              </button>
            ) : (
              <button
                type="button"
                onClick={handleGetPasses}
                className="w-full py-3.5 rounded-full bg-[#FFB020] hover:bg-[#E69E00] text-[#0B0B0F] font-bold text-sm min-h-[48px] transition-colors"
              >
                Get Passes {totalSelectedTickets > 0 ? `• ${formatMoney(estimatedTotal)}` : ''}
              </button>
            )}
          </aside>
        </div>
      </div>
    </AppShell>
  );
}
