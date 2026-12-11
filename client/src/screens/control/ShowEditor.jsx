import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { showService } from '../../services/showService';
import AppShell from '../../shell/AppShell';
import ShowWizard from './ShowWizard';

export default function ShowEditor() {
  const { id } = useParams();
  const [show, setShow] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    showService
      .getShow(id)
      .then(setShow)
      .catch((err) => toast.error(err.message))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <AppShell>
        <div className="h-80 bg-[#171724] rounded-[20px] animate-pulse" />
      </AppShell>
    );
  }

  if (!show) return null;

  return <ShowWizard initialShow={show} showId={id} />;
}
