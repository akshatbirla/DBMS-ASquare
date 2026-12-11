import { Building2, Database, Palette } from 'lucide-react';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { BRAND_NAME } from '../../config/brand';
import { orderService } from '../../services/orderService';
import AppShell from '../../shell/AppShell';
import BreadcrumbTrail from '../../shell/BreadcrumbTrail';

export default function Preferences() {
  const [orgForm, setOrgForm] = useState({ org_name: '', slug: '', bio: '', logo_url: '' });
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    orderService
      .getMyOrganizer()
      .then((org) => {
        if (org) {
          setOrgForm({
            org_name: org.org_name || '',
            slug: org.slug || '',
            bio: org.bio || '',
            logo_url: org.logo_url || '',
          });
        }
      })
      .catch(() => {});
  }, []);

  const handleSaveOrg = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await orderService.updateMyOrganizer(orgForm);
      toast.success('Organizer profile updated');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AppShell>
      <div className="max-w-3xl space-y-6">
        <div>
          <BreadcrumbTrail
            items={[
              { label: 'Overview', to: '/control/overview' },
              { label: 'Preferences' },
            ]}
          />
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold uppercase text-[#F5F2EA]">
            Preferences &amp; Organizer Profile
          </h1>
        </div>

        <form
          onSubmit={handleSaveOrg}
          className="bg-[#15151D] border border-white/10 rounded-[20px] p-6 space-y-4"
        >
          <div className="flex items-center gap-2 text-[#FFB020]">
            <Building2 className="w-5 h-5" />
            <h2 className="font-display text-lg font-bold uppercase text-[#F5F2EA]">
              Organizer Profile
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#9A97A3] mb-1.5">
                Organizer Name
              </label>
              <input
                type="text"
                value={orgForm.org_name}
                onChange={(e) => setOrgForm({ ...orgForm, org_name: e.target.value })}
                className="w-full bg-[#0B0B0F] border border-white/10 rounded-full px-4 py-3 text-sm text-[#F5F2EA]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#9A97A3] mb-1.5">
                Public Slug (/organizer/:slug)
              </label>
              <input
                type="text"
                value={orgForm.slug}
                onChange={(e) => setOrgForm({ ...orgForm, slug: e.target.value })}
                className="w-full bg-[#0B0B0F] border border-white/10 rounded-full px-4 py-3 text-sm font-mono text-[#F5F2EA]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#9A97A3] mb-1.5">Logo URL</label>
            <input
              type="url"
              value={orgForm.logo_url}
              onChange={(e) => setOrgForm({ ...orgForm, logo_url: e.target.value })}
              className="w-full bg-[#0B0B0F] border border-white/10 rounded-full px-4 py-3 text-sm text-[#F5F2EA]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#9A97A3] mb-1.5">Bio</label>
            <textarea
              rows={3}
              value={orgForm.bio}
              onChange={(e) => setOrgForm({ ...orgForm, bio: e.target.value })}
              className="w-full bg-[#0B0B0F] border border-white/10 rounded-2xl p-4 text-sm text-[#F5F2EA]"
            />
          </div>

          <button
            type="submit"
            disabled={busy}
            className="px-6 py-3 rounded-full bg-[#FFB020] text-[#0B0B0F] font-bold text-sm"
          >
            {busy ? 'Saving...' : 'Save Organizer Profile'}
          </button>
        </form>

        <div className="bg-[#15151D] border border-white/10 rounded-[20px] p-6 space-y-2">
          <div className="flex items-center gap-2 text-[#FFB020]">
            <Palette className="w-5 h-5" />
            <h2 className="font-display text-lg font-bold uppercase text-[#F5F2EA]">
              Brand &amp; Tax Config
            </h2>
          </div>
          <p className="text-sm text-[#9A97A3]">
            Brand Name: <strong className="text-[#F5F2EA]">{BRAND_NAME}</strong> (configured in{' '}
            <code className="text-[#FFB020]">src/config/brand.js</code>).
          </p>
          <p className="text-xs text-[#9A97A3]">
            Tax/Fee Rate: <code className="text-[#FFB020]">FESTORA_TAX_RATE</code> env variable (defaults to 0%).
          </p>
        </div>

        <div className="bg-[#15151D] border border-white/10 rounded-[20px] p-6 space-y-2">
          <div className="flex items-center gap-2 text-[#FFB020]">
            <Database className="w-5 h-5" />
            <h2 className="font-display text-lg font-bold uppercase text-[#F5F2EA]">
              Database Info
            </h2>
          </div>
          <p className="text-sm text-[#9A97A3]">
            PostgreSQL 15+ (<code className="text-[#F5F2EA]">festora_db</code> on{' '}
            <code className="text-[#F5F2EA]">festora-db-2</code>), 22 tables, native parameterized{' '}
            <code className="text-[#FFB020]">pg</code> SQL.
          </p>
        </div>
      </div>
    </AppShell>
  );
}
