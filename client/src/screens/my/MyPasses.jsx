import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { useSession } from '../../hooks/useSession';
import { bookingService } from '../../services/bookingService';
import AppShell from '../../shell/AppShell';
import ConfirmSheet from '../../widgets/ConfirmSheet';
import EmptyArena from '../../widgets/EmptyArena';
import PassCard from '../../widgets/PassCard';

export default function MyPasses() {
  const [passes, setPasses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [targetCancel, setTargetCancel] = useState(null);
  const [busy, setBusy] = useState(false);
  const { refreshAlerts } = useSession();
  const navigate = useNavigate();

  const loadPasses = useCallback(async () => {
    setLoading(true);
    try {
      const data = await bookingService.getMyPasses();
      setPasses(data || []);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPasses();
  }, [loadPasses]);

  const handleConfirmCancel = async () => {
    if (!targetCancel) return;
    setBusy(true);
    try {
      await bookingService.cancelPass(targetCancel.id);
      setTargetCancel(null);
      toast.success('Pass cancelled and seat freed');
      await refreshAlerts();
      await loadPasses();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AppShell>
      <div className="space-y-6">
        <div>
          <p className="text-xs uppercase tracking-widest text-[#FFB020] font-semibold">
            Wallet
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-[#F5F2EA] mt-1">
            My Passes
          </h1>
        </div>

        {loading ? (
          <div className="space-y-4">
            {[1, 2].map((n) => (
              <div
                key={n}
                className="h-32 bg-[#171724] border border-[#2A2A40] rounded-[20px] animate-pulse"
              />
            ))}
          </div>
        ) : passes.length === 0 ? (
          <EmptyArena
            title="You have no passes yet"
            subtitle="Explore upcoming campus shows and grab your pass."
            actionLabel="Explore Shows"
            onAction={() => navigate('/explore')}
          />
        ) : (
          <div className="space-y-4">
            {passes.map((pass) => (
              <PassCard
                key={pass.id}
                pass={pass}
                onCancel={(p) => setTargetCancel(p)}
              />
            ))}
          </div>
        )}
      </div>

      <ConfirmSheet
        open={Boolean(targetCancel)}
        onClose={() => setTargetCancel(null)}
        onConfirm={handleConfirmCancel}
        loading={busy}
        title="Cancel this pass?"
        message={
          targetCancel
            ? `Cancel pass ${targetCancel.pass_code} for "${targetCancel.headline}"? Your seat will be released immediately.`
            : ''
        }
        confirmLabel="Yes, Cancel Pass"
      />
    </AppShell>
  );
}
