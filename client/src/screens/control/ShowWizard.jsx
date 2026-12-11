import { ArrowLeft, ArrowRight, Check, Plus, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { authService } from '../../services/authService';
import { orderService } from '../../services/orderService';
import { showService } from '../../services/showService';
import AppShell from '../../shell/AppShell';
import BreadcrumbTrail from '../../shell/BreadcrumbTrail';

export default function ShowWizard({ initialShow = null, showId = null }) {
  const isEdit = Boolean(showId && initialShow);
  const navigate = useNavigate();

  const [step, setStep] = useState(1);
  const [tags, setTags] = useState([]);
  const [venues, setVenues] = useState([]);
  const [crewList, setCrewList] = useState([]);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  const [form, setForm] = useState({
    headline: initialShow?.headline || '',
    details: initialShow?.details || '',
    tag_id: initialShow?.tag_id || '',
    venue_id: initialShow?.venue_id || '',
    place: initialShow?.place || '',
    poster_url: initialShow?.poster_url || '',
    lineup: initialShow?.lineup || '',
    schedule_note: initialShow?.schedule_note || '',
    seat_limit: initialShow?.seat_limit ? String(initialShow.seat_limit) : '150',
    booking_cutoff: initialShow?.booking_cutoff
      ? new Date(initialShow.booking_cutoff).toISOString().slice(0, 16)
      : '',
    ticket_price: initialShow?.ticket_price !== undefined ? String(initialShow.ticket_price) : '0',
  });

  const [dates, setDates] = useState(
    initialShow?.dates?.length
      ? initialShow.dates.map((d) => ({
          show_day: new Date(d.show_day).toISOString().slice(0, 10),
          gates_open: String(d.gates_open).slice(0, 5),
          gates_close: String(d.gates_close).slice(0, 5),
        }))
      : [{ show_day: '', gates_open: '18:00', gates_close: '22:00' }]
  );

  const [tickets, setTickets] = useState([
    { ticket_name: 'General Pass', ticket_kind: 'paid', price: '199', quantity_limit: '150', per_order_limit: '4' },
  ]);
  const [addons, setAddons] = useState([]);
  const [questions, setQuestions] = useState([]);
  const [selectedCrew, setSelectedCrew] = useState([]);

  useEffect(() => {
    Promise.all([
      showService.listTags(),
      orderService.listVenues(),
      authService.listMembers({ role: 'crew', limit: 50 }),
    ])
      .then(([tRes, vRes, cRes]) => {
        setTags(tRes || []);
        setVenues(vRes || []);
        setCrewList(cRes.items || []);
        if (!form.tag_id && tRes?.length) setForm((p) => ({ ...p, tag_id: tRes[0].id }));
        if (!form.venue_id && vRes?.length) {
          setForm((p) => ({
            ...p,
            venue_id: vRes[0].id,
            place: p.place || vRes[0].venue_name,
          }));
        }
      })
      .catch(() => {});
  }, []);

  const update = (k, v) => setForm((prev) => ({ ...prev, [k]: v }));

  const validateStep1 = () => {
    const e = {};
    if (!form.headline.trim()) e.headline = 'Show headline is required';
    if (!form.details.trim()) e.details = 'Details are required';
    if (!form.tag_id) e.tag_id = 'Select an arena tag';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const validateStep2 = () => {
    const e = {};
    if (!form.place.trim()) e.place = 'Venue place is required';
    const seats = Number(form.seat_limit);
    if (!seats || seats < 1 || seats > 5000) e.seat_limit = 'Seats must be 1–5000';
    if (!form.booking_cutoff) e.booking_cutoff = 'Booking cutoff is required';
    if (!isEdit && (!dates[0]?.show_day || dates[0].gates_close <= dates[0].gates_open)) {
      e.dates = 'At least one valid date with gates_close > gates_open is required';
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleNext = () => {
    if (step === 1 && validateStep1()) setStep(2);
    else if (step === 2 && validateStep2()) setStep(3);
  };

  const handleSubmit = async (targetStatus = 'idea') => {
    if (!validateStep1() || !validateStep2()) return;
    setBusy(true);
    try {
      const payload = {
        ...form,
        venue_id: form.venue_id || null,
        seat_limit: Number(form.seat_limit),
        ticket_price: Number(form.ticket_price || 0),
        booking_cutoff: new Date(form.booking_cutoff).toISOString(),
        ...(isEdit
          ? {}
          : {
              show_status: targetStatus,
              dates: dates.filter((d) => d.show_day),
              ticket_types: tickets.filter((t) => t.ticket_name.trim()),
              addons: addons.filter((a) => a.addon_name.trim()),
              questions: questions.filter((q) => q.question_text.trim()),
              crew_ids: selectedCrew,
            }),
      };

      if (isEdit) {
        await showService.updateShow(showId, payload);
        toast.success('Show updated');
        navigate(`/control/shows/${showId}`);
      } else {
        await showService.createShow(payload);
        toast.success(targetStatus === 'live' ? 'Show created and Live!' : 'Show saved as Idea');
        navigate('/control/shows');
      }
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AppShell>
      <div className="max-w-3xl space-y-6">
        <BreadcrumbTrail
          items={[
            { label: 'Overview', to: '/control/overview' },
            { label: 'Shows', to: '/control/shows' },
            { label: isEdit ? `Edit: ${initialShow.headline}` : 'New Show Wizard' },
          ]}
        />

        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold uppercase text-[#F5F2EA]">
            {isEdit ? 'Edit Show' : 'Create a New Show'}
          </h1>
          <p className="text-sm text-[#9A97A3] mt-1">Step {step} of 3</p>
        </div>

        <div className="grid grid-cols-3 gap-3">
          {[
            { num: 1, title: 'Basics' },
            { num: 2, title: 'Place & Dates' },
            { num: 3, title: 'Tickets & Crew' },
          ].map((s) => (
            <div
              key={s.num}
              className={`p-3.5 rounded-2xl border text-xs font-semibold flex items-center gap-2 ${
                step === s.num
                  ? 'bg-[#1D1D28] border-[#FFB020] text-[#F5F2EA]'
                  : step > s.num
                    ? 'bg-[#15151D] border-[#2DD4BF]/50 text-[#2DD4BF]'
                    : 'bg-[#15151D] border-white/10 text-[#9A97A3]'
              }`}
            >
              <span className="w-6 h-6 rounded-full bg-[#0B0B0F] flex items-center justify-center shrink-0">
                {step > s.num ? <Check className="w-3.5 h-3.5" /> : s.num}
              </span>
              <span className="truncate">{s.title}</span>
            </div>
          ))}
        </div>

        <div className="bg-[#15151D] border border-white/10 rounded-[20px] p-6 sm:p-8 space-y-5">
          {step === 1 && (
            <>
              <div>
                <label className="block text-xs font-semibold text-[#9A97A3] mb-1.5">
                  Show Headline *
                </label>
                <input
                  type="text"
                  value={form.headline}
                  onChange={(e) => update('headline', e.target.value)}
                  className="w-full bg-[#0B0B0F] border border-white/10 rounded-full px-4 py-3 text-sm text-[#F5F2EA]"
                />
                {errors.headline && <p className="text-xs text-red-400 mt-1">{errors.headline}</p>}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#9A97A3] mb-1.5">
                    Tag *
                  </label>
                  <select
                    value={form.tag_id}
                    onChange={(e) => update('tag_id', e.target.value)}
                    className="w-full bg-[#0B0B0F] border border-white/10 rounded-full px-4 py-3 text-sm text-[#F5F2EA]"
                  >
                    {tags.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.tag_name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#9A97A3] mb-1.5">
                    Poster URL
                  </label>
                  <input
                    type="url"
                    value={form.poster_url}
                    onChange={(e) => update('poster_url', e.target.value)}
                    className="w-full bg-[#0B0B0F] border border-white/10 rounded-full px-4 py-3 text-sm text-[#F5F2EA]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#9A97A3] mb-1.5">
                  Lineup / Speakers (comma-separated)
                </label>
                <input
                  type="text"
                  value={form.lineup}
                  onChange={(e) => update('lineup', e.target.value)}
                  placeholder="DJ Kairo, The Midnight Echoes"
                  className="w-full bg-[#0B0B0F] border border-white/10 rounded-full px-4 py-3 text-sm text-[#F5F2EA]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#9A97A3] mb-1.5">
                  Schedule Note
                </label>
                <input
                  type="text"
                  value={form.schedule_note}
                  onChange={(e) => update('schedule_note', e.target.value)}
                  placeholder="18:30 Gates Open | 20:00 Headliner"
                  className="w-full bg-[#0B0B0F] border border-white/10 rounded-full px-4 py-3 text-sm text-[#F5F2EA]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#9A97A3] mb-1.5">
                  Show Details *
                </label>
                <textarea
                  rows={3}
                  value={form.details}
                  onChange={(e) => update('details', e.target.value)}
                  className="w-full bg-[#0B0B0F] border border-white/10 rounded-2xl p-4 text-sm text-[#F5F2EA]"
                />
                {errors.details && <p className="text-xs text-red-400 mt-1">{errors.details}</p>}
              </div>
            </>
          )}

          {step === 2 && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#9A97A3] mb-1.5">
                    Saved Venue
                  </label>
                  <select
                    value={form.venue_id}
                    onChange={(e) => {
                      const v = venues.find((x) => x.id === e.target.value);
                      update('venue_id', e.target.value);
                      if (v) update('place', v.venue_name);
                    }}
                    className="w-full bg-[#0B0B0F] border border-white/10 rounded-full px-4 py-3 text-sm text-[#F5F2EA]"
                  >
                    <option value="">Custom place</option>
                    {venues.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.venue_name} {v.is_online ? '(Online)' : ''}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#9A97A3] mb-1.5">
                    Display Place *
                  </label>
                  <input
                    type="text"
                    value={form.place}
                    onChange={(e) => update('place', e.target.value)}
                    className="w-full bg-[#0B0B0F] border border-white/10 rounded-full px-4 py-3 text-sm text-[#F5F2EA]"
                  />
                  {errors.place && <p className="text-xs text-red-400 mt-1">{errors.place}</p>}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#9A97A3] mb-1.5">
                    Seat Limit *
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="5000"
                    value={form.seat_limit}
                    onChange={(e) => update('seat_limit', e.target.value)}
                    className="w-full bg-[#0B0B0F] border border-white/10 rounded-full px-4 py-3 text-sm text-[#F5F2EA]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#9A97A3] mb-1.5">
                    Base Price (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={form.ticket_price}
                    onChange={(e) => update('ticket_price', e.target.value)}
                    className="w-full bg-[#0B0B0F] border border-white/10 rounded-full px-4 py-3 text-sm text-[#F5F2EA]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#9A97A3] mb-1.5">
                    Booking Cutoff *
                  </label>
                  <input
                    type="datetime-local"
                    value={form.booking_cutoff}
                    onChange={(e) => update('booking_cutoff', e.target.value)}
                    className="w-full bg-[#0B0B0F] border border-white/10 rounded-full px-4 py-3 text-sm text-[#F5F2EA]"
                  />
                  {errors.booking_cutoff && (
                    <p className="text-xs text-red-400 mt-1">{errors.booking_cutoff}</p>
                  )}
                </div>
              </div>

              {!isEdit && (
                <div className="space-y-3 pt-2 border-t border-white/10">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold uppercase text-[#9A97A3]">
                      Show Dates (Single or Multi-date)
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        setDates([...dates, { show_day: '', gates_open: '18:00', gates_close: '22:00' }])
                      }
                      className="inline-flex items-center gap-1 text-xs font-bold text-[#FFB020]"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add Date
                    </button>
                  </div>
                  {dates.map((d, idx) => (
                    <div key={idx} className="grid grid-cols-1 sm:grid-cols-4 gap-2 items-center">
                      <input
                        type="date"
                        value={d.show_day}
                        onChange={(e) => {
                          const next = [...dates];
                          next[idx].show_day = e.target.value;
                          setDates(next);
                        }}
                        className="bg-[#0B0B0F] border border-white/10 rounded-full px-3 py-2 text-xs text-[#F5F2EA]"
                      />
                      <input
                        type="time"
                        value={d.gates_open}
                        onChange={(e) => {
                          const next = [...dates];
                          next[idx].gates_open = e.target.value;
                          setDates(next);
                        }}
                        className="bg-[#0B0B0F] border border-white/10 rounded-full px-3 py-2 text-xs text-[#F5F2EA]"
                      />
                      <input
                        type="time"
                        value={d.gates_close}
                        onChange={(e) => {
                          const next = [...dates];
                          next[idx].gates_close = e.target.value;
                          setDates(next);
                        }}
                        className="bg-[#0B0B0F] border border-white/10 rounded-full px-3 py-2 text-xs text-[#F5F2EA]"
                      />
                      {dates.length > 1 && (
                        <button
                          type="button"
                          onClick={() => setDates(dates.filter((_, i) => i !== idx))}
                          className="text-red-400 text-xs inline-flex items-center gap-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" /> Remove
                        </button>
                      )}
                    </div>
                  ))}
                  {errors.dates && <p className="text-xs text-red-400">{errors.dates}</p>}
                </div>
              )}
            </>
          )}

          {step === 3 && (
            <div className="space-y-6">
              {!isEdit && (
                <>
                  {/* Ticket Types */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-semibold uppercase text-[#FFB020]">
                        Ticket Tiers
                      </p>
                      <button
                        type="button"
                        onClick={() =>
                          setTickets([
                            ...tickets,
                            { ticket_name: '', ticket_kind: 'paid', price: '0', quantity_limit: '50', per_order_limit: '4' },
                          ])
                        }
                        className="inline-flex items-center gap-1 text-xs font-bold text-[#FFB020]"
                      >
                        <Plus className="w-3.5 h-3.5" /> Add Tier
                      </button>
                    </div>
                    {tickets.map((t, idx) => (
                      <div key={idx} className="grid grid-cols-1 sm:grid-cols-5 gap-2">
                        <input
                          type="text"
                          placeholder="Tier name"
                          value={t.ticket_name}
                          onChange={(e) => {
                            const next = [...tickets];
                            next[idx].ticket_name = e.target.value;
                            setTickets(next);
                          }}
                          className="sm:col-span-2 bg-[#0B0B0F] border border-white/10 rounded-full px-3 py-2 text-xs text-[#F5F2EA]"
                        />
                        <select
                          value={t.ticket_kind}
                          onChange={(e) => {
                            const next = [...tickets];
                            next[idx].ticket_kind = e.target.value;
                            setTickets(next);
                          }}
                          className="bg-[#0B0B0F] border border-white/10 rounded-full px-3 py-2 text-xs text-[#F5F2EA]"
                        >
                          <option value="free">Free</option>
                          <option value="paid">Paid</option>
                          <option value="tiered">Tiered</option>
                          <option value="donation">Donation</option>
                        </select>
                        <input
                          type="number"
                          placeholder="Price ₹"
                          value={t.price}
                          onChange={(e) => {
                            const next = [...tickets];
                            next[idx].price = e.target.value;
                            setTickets(next);
                          }}
                          className="bg-[#0B0B0F] border border-white/10 rounded-full px-3 py-2 text-xs text-[#F5F2EA]"
                        />
                        <input
                          type="number"
                          placeholder="Qty"
                          value={t.quantity_limit}
                          onChange={(e) => {
                            const next = [...tickets];
                            next[idx].quantity_limit = e.target.value;
                            setTickets(next);
                          }}
                          className="bg-[#0B0B0F] border border-white/10 rounded-full px-3 py-2 text-xs text-[#F5F2EA]"
                        />
                      </div>
                    ))}
                  </div>

                  {/* Addons */}
                  <div className="space-y-2 pt-3 border-t border-white/10">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-semibold uppercase text-[#9A97A3]">
                        Add-ons (Optional)
                      </p>
                      <button
                        type="button"
                        onClick={() =>
                          setAddons([...addons, { addon_name: '', addon_price: '99', stock_limit: '50' }])
                        }
                        className="text-xs font-bold text-[#FFB020]"
                      >
                        + Add-on
                      </button>
                    </div>
                    {addons.map((a, idx) => (
                      <div key={idx} className="grid grid-cols-3 gap-2">
                        <input
                          type="text"
                          placeholder="Merch / Food"
                          value={a.addon_name}
                          onChange={(e) => {
                            const next = [...addons];
                            next[idx].addon_name = e.target.value;
                            setAddons(next);
                          }}
                          className="bg-[#0B0B0F] border border-white/10 rounded-full px-3 py-2 text-xs text-[#F5F2EA]"
                        />
                        <input
                          type="number"
                          placeholder="Price ₹"
                          value={a.addon_price}
                          onChange={(e) => {
                            const next = [...addons];
                            next[idx].addon_price = e.target.value;
                            setAddons(next);
                          }}
                          className="bg-[#0B0B0F] border border-white/10 rounded-full px-3 py-2 text-xs text-[#F5F2EA]"
                        />
                        <input
                          type="number"
                          placeholder="Stock"
                          value={a.stock_limit}
                          onChange={(e) => {
                            const next = [...addons];
                            next[idx].stock_limit = e.target.value;
                            setAddons(next);
                          }}
                          className="bg-[#0B0B0F] border border-white/10 rounded-full px-3 py-2 text-xs text-[#F5F2EA]"
                        />
                      </div>
                    ))}
                  </div>

                  {/* Registration Questions */}
                  <div className="space-y-2 pt-3 border-t border-white/10">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-semibold uppercase text-[#9A97A3]">
                        Checkout Questions (Optional)
                      </p>
                      <button
                        type="button"
                        onClick={() =>
                          setQuestions([
                            ...questions,
                            { question_text: '', question_kind: 'text', is_required: false },
                          ])
                        }
                        className="text-xs font-bold text-[#FFB020]"
                      >
                        + Question
                      </button>
                    </div>
                    {questions.map((q, idx) => (
                      <div key={idx} className="grid grid-cols-1 sm:grid-cols-3 gap-2 items-center">
                        <input
                          type="text"
                          placeholder="Question text"
                          value={q.question_text}
                          onChange={(e) => {
                            const next = [...questions];
                            next[idx].question_text = e.target.value;
                            setQuestions(next);
                          }}
                          className="sm:col-span-2 bg-[#0B0B0F] border border-white/10 rounded-full px-3 py-2 text-xs text-[#F5F2EA]"
                        />
                        <select
                          value={q.question_kind}
                          onChange={(e) => {
                            const next = [...questions];
                            next[idx].question_kind = e.target.value;
                            setQuestions(next);
                          }}
                          className="bg-[#0B0B0F] border border-white/10 rounded-full px-3 py-2 text-xs text-[#F5F2EA]"
                        >
                          <option value="text">Text</option>
                          <option value="yes_no">Yes / No</option>
                          <option value="single_choice">Single Choice</option>
                        </select>
                      </div>
                    ))}
                  </div>

                  {/* Crew Picks */}
                  {crewList.length > 0 && (
                    <div className="space-y-2 pt-3 border-t border-white/10">
                      <p className="text-xs font-semibold uppercase text-[#9A97A3]">
                        Assign Crew Leads
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {crewList.map((c) => {
                          const active = selectedCrew.includes(c.id);
                          return (
                            <button
                              key={c.id}
                              type="button"
                              onClick={() =>
                                setSelectedCrew((prev) =>
                                  active ? prev.filter((x) => x !== c.id) : [...prev, c.id]
                                )
                              }
                              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border ${
                                active
                                  ? 'bg-[#FFB020] text-[#0B0B0F] border-[#FFB020]'
                                  : 'bg-[#0B0B0F] text-[#F5F2EA] border-white/10'
                              }`}
                            >
                              {c.display_name}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </>
              )}

              {isEdit && (
                <p className="text-sm text-[#9A97A3]">
                  Review your updated details and click Save Changes below.
                </p>
              )}
            </div>
          )}

          {/* Wizard Footer */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-white/10">
            {step > 1 ? (
              <button
                type="button"
                onClick={() => setStep(step - 1)}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-[#1D1D28] border border-white/10 text-sm font-semibold text-[#F5F2EA] min-h-[48px]"
              >
                <ArrowLeft className="w-4 h-4" />
                Back
              </button>
            ) : (
              <div />
            )}

            {step < 3 ? (
              <button
                type="button"
                onClick={handleNext}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#FFB020] hover:bg-[#E69E00] text-[#0B0B0F] text-sm font-bold min-h-[48px]"
              >
                Next
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : isEdit ? (
              <button
                type="button"
                disabled={busy}
                onClick={() => handleSubmit()}
                className="px-7 py-3 rounded-full bg-[#FFB020] text-[#0B0B0F] text-sm font-bold min-h-[48px]"
              >
                {busy ? 'Saving...' : 'Save Changes'}
              </button>
            ) : (
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleSubmit('idea')}
                  className="px-6 py-3 rounded-full bg-[#1D1D28] border border-white/10 hover:border-[#FFB020] text-[#F5F2EA] text-sm font-semibold min-h-[48px]"
                >
                  Save as Idea
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleSubmit('live')}
                  className="px-6 py-3 rounded-full bg-[#FFB020] text-[#0B0B0F] text-sm font-bold min-h-[48px]"
                >
                  Go Live Now
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
