import { ArrowLeft, CheckCircle2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { useSession } from '../../hooks/useSession';
import { orderService } from '../../services/orderService';
import { showService } from '../../services/showService';
import AppShell from '../../shell/AppShell';
import { formatMoney } from '../../utils/money';
import BottomSheet from '../../widgets/BottomSheet';

export default function Checkout() {
  const { showId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { refreshAlerts } = useSession();

  const selection = location.state;
  const [show, setShow] = useState(null);
  const [answers, setAnswers] = useState({});
  const [marketingOptIn, setMarketingOptIn] = useState(false);
  const [busy, setBusy] = useState(false);
  const [successData, setSuccessData] = useState(null);

  useEffect(() => {
    showService
      .getShow(showId)
      .then(setShow)
      .catch((err) => toast.error(err.message));
  }, [showId]);

  if (!selection || !selection.items?.length) {
    return (
      <AppShell showRail={false}>
        <div className="max-w-lg mx-auto py-12 text-center bg-[#15151D] border border-white/10 rounded-[20px] p-8 space-y-4">
          <h1 className="font-display text-2xl font-bold text-[#F5F2EA]">
            No tickets selected
          </h1>
          <p className="text-sm text-[#9A97A3]">
            Choose your ticket tiers on the show page before checking out.
          </p>
          <Link
            to={`/show/${showId}`}
            className="inline-flex px-6 py-3 rounded-full bg-[#FFB020] text-[#0B0B0F] font-bold text-sm"
          >
            Return to Show
          </Link>
        </div>
      </AppShell>
    );
  }

  const subtotal =
    selection.items.reduce((acc, it) => acc + it.unit_price * it.quantity, 0) +
    (selection.addons || []).reduce((acc, a) => acc + a.unit_price * a.quantity, 0);

  const discount = selection.promo
    ? selection.promo.discount_kind === 'percent'
      ? (subtotal * Number(selection.promo.discount_value)) / 100
      : Math.min(subtotal, Number(selection.promo.discount_value))
    : 0;

  const total = Math.max(subtotal - discount, 0);

  const handleConfirm = async (e) => {
    e.preventDefault();
    for (const q of show?.questions || []) {
      if (q.is_required && !String(answers[q.id] || '').trim()) {
        toast.error(`Please answer: ${q.question_text}`);
        return;
      }
    }

    setBusy(true);
    try {
      const payload = {
        show_id: showId,
        show_date_id: selection.showDateId || null,
        items: selection.items.map((it) => ({
          ticket_type_id: it.ticket_type_id,
          quantity: it.quantity,
          donation_amount: it.donation_amount,
        })),
        addons: (selection.addons || []).map((a) => ({
          addon_id: a.addon_id,
          quantity: a.quantity,
        })),
        answers: Object.entries(answers).map(([question_id, answer_text]) => ({
          question_id,
          answer_text: String(answer_text),
        })),
        promo_code: selection.promo?.code || '',
        marketing_opt_in: marketingOptIn,
      };

      const res = await orderService.checkout(payload);
      await refreshAlerts();
      if (res.status === 'waitlisted') {
        toast.info(res.message);
        navigate('/my/home');
      } else {
        setSuccessData(res);
        toast.success('Order confirmed!');
      }
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AppShell showRail={false}>
      <div className="max-w-2xl mx-auto space-y-6 pb-20">
        <Link
          to={`/show/${showId}`}
          className="inline-flex items-center gap-2 text-xs font-semibold text-[#9A97A3] hover:text-[#FFB020]"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to {show?.headline || 'Show'}
        </Link>

        <h1 className="font-display text-3xl font-extrabold uppercase text-[#F5F2EA]">
          Checkout
        </h1>

        {/* Order Summary Card */}
        <div className="bg-[#15151D] border border-white/10 rounded-[20px] p-6 space-y-4">
          <h2 className="font-display text-base font-bold uppercase text-[#FFB020]">
            Order Summary — {show?.headline}
          </h2>

          <div className="space-y-2 text-sm">
            {selection.items.map((it) => (
              <div key={it.ticket_type_id} className="flex justify-between">
                <span className="text-[#F5F2EA]">
                  {it.quantity} × {it.ticket_name}
                </span>
                <span className="font-mono text-[#F5F2EA]">
                  {formatMoney(it.unit_price * it.quantity)}
                </span>
              </div>
            ))}
            {(selection.addons || []).map((a) => (
              <div key={a.addon_id} className="flex justify-between text-xs text-[#9A97A3]">
                <span>
                  + {a.quantity} × {a.addon_name}
                </span>
                <span className="font-mono">{formatMoney(a.unit_price * a.quantity)}</span>
              </div>
            ))}
          </div>

          <div className="border-t border-white/10 pt-3 space-y-1.5 text-sm">
            <div className="flex justify-between text-[#9A97A3]">
              <span>Subtotal</span>
              <span className="font-mono">{formatMoney(subtotal)}</span>
            </div>
            {discount > 0 && (
              <div className="flex justify-between text-[#2DD4BF]">
                <span>Promo ({selection.promo?.code})</span>
                <span className="font-mono">-{formatMoney(discount)}</span>
              </div>
            )}
            <div className="flex justify-between text-[#9A97A3] text-xs">
              <span>Campus Fee / Tax</span>
              <span className="font-mono">₹0</span>
            </div>
            <div className="flex justify-between font-display font-bold text-lg text-[#F5F2EA] pt-2 border-t border-white/10">
              <span>Total</span>
              <span className="font-mono text-[#FFB020]">{formatMoney(total)}</span>
            </div>
          </div>
        </div>

        {/* Registration Questions */}
        <form onSubmit={handleConfirm} className="space-y-5">
          {show?.questions?.length > 0 && (
            <div className="bg-[#15151D] border border-white/10 rounded-[20px] p-6 space-y-4">
              <h2 className="font-display text-base font-bold uppercase text-[#F5F2EA]">
                Attendee Questions
              </h2>
              {show.questions.map((q) => (
                <div key={q.id}>
                  <label className="block text-xs font-semibold text-[#9A97A3] mb-1.5">
                    {q.question_text} {q.is_required ? '*' : ''}
                  </label>
                  {q.question_kind === 'text' && (
                    <input
                      type="text"
                      value={answers[q.id] || ''}
                      onChange={(e) => setAnswers({ ...answers, [q.id]: e.target.value })}
                      className="w-full bg-[#0B0B0F] border border-white/10 focus:border-[#FFB020] rounded-full px-4 py-3 text-sm text-[#F5F2EA] focus:outline-none"
                    />
                  )}
                  {q.question_kind === 'single_choice' && (
                    <select
                      value={answers[q.id] || ''}
                      onChange={(e) => setAnswers({ ...answers, [q.id]: e.target.value })}
                      className="w-full bg-[#0B0B0F] border border-white/10 focus:border-[#FFB020] rounded-full px-4 py-3 text-sm text-[#F5F2EA] focus:outline-none"
                    >
                      <option value="">Select an option...</option>
                      {(q.choices || '')
                        .split(',')
                        .map((c) => c.trim())
                        .filter(Boolean)
                        .map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                    </select>
                  )}
                  {q.question_kind === 'yes_no' && (
                    <div className="flex gap-3">
                      {['Yes', 'No'].map((opt) => (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => setAnswers({ ...answers, [q.id]: opt })}
                          className={`px-5 py-2.5 rounded-full text-xs font-bold border ${
                            answers[q.id] === opt
                              ? 'bg-[#FFB020] text-[#0B0B0F] border-[#FFB020]'
                              : 'bg-[#0B0B0F] text-[#F5F2EA] border-white/10'
                          }`}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          <label className="flex items-center gap-3 p-4 rounded-2xl bg-[#15151D] border border-white/10 text-xs text-[#9A97A3] cursor-pointer">
            <input
              type="checkbox"
              checked={marketingOptIn}
              onChange={(e) => setMarketingOptIn(e.target.checked)}
              className="accent-[#FFB020] w-4 h-4"
            />
            <span>Keep me updated on upcoming campus shows and early-bird drops.</span>
          </label>

          <button
            type="submit"
            disabled={busy}
            className="w-full py-4 rounded-full bg-[#FFB020] hover:bg-[#E69E00] text-[#0B0B0F] font-bold text-sm min-h-[48px] disabled:opacity-50"
          >
            {busy ? 'Confirming Order...' : `Confirm Booking • ${formatMoney(total)}`}
          </button>
        </form>
      </div>

      {/* Success BottomSheet */}
      <BottomSheet
        open={Boolean(successData)}
        onClose={() => navigate('/my/passes')}
        title="Passes Confirmed!"
        subtitle="Your order was committed atomically in PostgreSQL."
      >
        {successData && (
          <div className="space-y-4">
            <div className="bg-[#0B0B0F] border border-[#2DD4BF]/40 rounded-2xl p-5 text-center space-y-3">
              <CheckCircle2 className="w-10 h-10 text-[#2DD4BF] mx-auto" />
              {successData.bookings?.map((b) => (
                <div key={b.id} className="py-2 border-b border-white/10 last:border-0">
                  <p className="text-xs text-[#9A97A3]">{b.ticket_name}</p>
                  <p className="font-mono text-2xl font-bold text-[#FFB020]">{b.pass_code}</p>
                </div>
              ))}
            </div>
            <Link
              to="/my/passes"
              className="block w-full py-3.5 rounded-full bg-[#FFB020] text-[#0B0B0F] font-bold text-sm text-center"
            >
              Open My Passes
            </Link>
          </div>
        )}
      </BottomSheet>
    </AppShell>
  );
}
