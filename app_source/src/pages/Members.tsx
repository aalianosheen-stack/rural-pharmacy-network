// Members: who is in the cooperative. Every member can pause or leave at any time.
import { BadgeCheck, Star } from 'lucide-react';
import { useApp } from '../store';
import { Badge, Button, Card, PageHead } from '../components/ui';
import { distanceKm } from '../lib/logic';

export default function Members() {
  const { data, me, t, ur, setActive } = useApp();
  const mine = data.pharmacies.find((p) => p.id === me)!;
  const done = (id: string) => data.requests.filter((r) => r.status === 'completed' && (r.supplierId === id || r.requesterId === id)).length;
  return (
    <>
      <PageHead title={t('navMembers')} sub={`${data.pharmacies.filter((p) => p.active).length} ${t('activeMembers')}`} />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {data.pharmacies.map((p) => (
          <Card key={p.id} className="p-5">
            <div className="flex items-start gap-3">
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-amber text-lg font-bold text-charcoal">{p.owner[0]}</span>
              <div className="min-w-0 flex-1">
                <p className="font-bold">{ur ? p.nameUr : p.name}</p>
                <p className="text-sm text-slate-500">{p.owner} · {ur ? p.villageUr : p.village}</p>
              </div>
              {p.id === me && <Badge tone="amber">{t('you')}</Badge>}
            </div>
            <dl className="mt-4 grid grid-cols-3 gap-2 text-center text-sm">
              <div className="rounded-xl bg-brand-50 p-2 dark:bg-night-3"><dt className="text-xs text-slate-500">{t('rating')}</dt><dd className="flex items-center justify-center gap-1 font-bold"><Star size={13} className="text-amber" />{p.rating}</dd></div>
              <div className="rounded-xl bg-brand-50 p-2 dark:bg-night-3"><dt className="text-xs text-slate-500">{t('transfers')}</dt><dd className="font-bold">{done(p.id)}</dd></div>
              <div className="rounded-xl bg-brand-50 p-2 dark:bg-night-3"><dt className="text-xs text-slate-500">{t('distance')}</dt><dd className="font-bold">{p.id === me ? '—' : `${distanceKm(mine, p)} km`}</dd></div>
            </dl>
            <p className="mt-3 flex items-center gap-1.5 text-xs text-slate-500"><BadgeCheck size={14} className="text-brand dark:text-amber" />{t('licence')} {p.licenseNo} · {t('since')} {new Date(p.joined).toLocaleDateString('en-GB', { month: 'short', year: 'numeric' })}</p>
            <div className="mt-3 flex items-center justify-between">
              <Badge tone={p.active ? 'green' : 'gray'}>{p.active ? t('active') : t('paused')}</Badge>
              {p.id === me && <Button size="sm" tone={p.active ? 'ghost' : 'primary'} onClick={() => setActive(p.id, !p.active)}>{p.active ? t('pauseMe') : t('rejoin')}</Button>}
            </div>
          </Card>
        ))}
      </div>
      <p className="mt-4 text-xs text-slate-500">{t('demoData')}</p>
    </>
  );
}
