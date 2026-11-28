// Expiry Exchange: stock that will probably expire before it sells — share it before it becomes a loss.
import { useState } from 'react';
import { Recycle } from 'lucide-react';
import { useApp } from '../store';
import { Badge, Button, Card, Empty, ExpiryBadge, PageHead, cx } from '../components/ui';
import RequestModal from '../components/RequestModal';
import { daysLeft, distanceKm, formatPKR, isShareable, surplusUnits } from '../lib/logic';
import type { StockItem } from '../types';

export default function Exchange() {
  const { data, me, t, ur } = useApp();
  const [tab, setTab] = useState<'network' | 'mine'>('network');
  const [pick, setPick] = useState<StockItem | null>(null);
  const mine = data.pharmacies.find((p) => p.id === me)!;
  const med = (id: string) => data.medicines.find((m) => m.id === id)!;
  const all = data.stock
    .filter((s) => surplusUnits(s) > 0 && isShareable(med(s.medicineId).category) && daysLeft(s.expiry) > 14)
    .sort((a, b) => a.expiry.localeCompare(b.expiry));
  const list = all.filter((s) => (tab === 'mine' ? s.pharmacyId === me : s.pharmacyId !== me && data.pharmacies.find((p) => p.id === s.pharmacyId)?.active));
  const total = list.reduce((a, s) => a + surplusUnits(s) * med(s.medicineId).unitPrice, 0);

  return (
    <>
      <PageHead title={t('navExchange')} sub={t('exchangeSub')} />
      <section className="mb-4 grid gap-3 sm:grid-cols-[1fr_auto]">
        <Card className="flex items-center gap-4 border-0 bg-brand p-5 text-cream dark:bg-brand">
          <Recycle size={34} className="text-amber" />
          <div>
            <p className="text-sm text-cream/80">{tab === 'mine' ? t('exMineTotal') : t('exNetTotal')}</p>
            <p className="text-3xl font-extrabold tabular-nums">{formatPKR(total)}</p>
          </div>
        </Card>
        <div className="flex gap-1 self-center rounded-2xl bg-white p-1 shadow-card dark:bg-night-2" role="tablist">
          {(['network', 'mine'] as const).map((x) => (
            <button key={x} role="tab" aria-selected={tab === x} onClick={() => setTab(x)} className={cx('h-11 rounded-xl px-4 text-sm font-bold', tab === x ? 'bg-brand text-cream' : 'hover:bg-brand-50 dark:hover:bg-night-3')}>{t(x === 'mine' ? 'exMine' : 'exNetwork')}</button>
          ))}
        </div>
      </section>
      {list.length === 0 ? (
        <Card><Empty icon={<Recycle />} title={t('exEmpty')} text={t('exEmptyText')} /></Card>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((s) => {
            const m = med(s.medicineId);
            const p = data.pharmacies.find((x) => x.id === s.pharmacyId)!;
            const units = surplusUnits(s);
            return (
              <Card key={s.id} className="flex flex-col p-5">
                <div className="flex items-start justify-between gap-2">
                  <p className="font-bold">{m.name}</p>
                  <ExpiryBadge iso={s.expiry} />
                </div>
                <p className="text-sm text-slate-500">{m.generic}</p>
                <p className="mt-3 text-sm"><b className="text-2xl tabular-nums">{units}</b> {t('unitsSpare')}</p>
                <p className="text-sm text-slate-500">{t('worth')} {formatPKR(units * m.unitPrice)}</p>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {tab === 'network' && <Badge tone="gray">{ur ? p.nameUr : p.name} · {distanceKm(mine, p)} km</Badge>}
                  <Badge tone="amber">{t('batch')} {s.batch}</Badge>
                </div>
                <div className="mt-auto pt-4">
                  {tab === 'network' ? (
                    <Button className="w-full" onClick={() => setPick(s)}>{t('takeIt')}</Button>
                  ) : (
                    <p className="rounded-xl bg-brand-50 p-3 text-xs text-brand dark:bg-night-3 dark:text-cream">{t('exListed')}</p>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}
      <p className="mt-4 text-xs text-slate-500">{t('exExplain')}</p>
      {pick && <RequestModal stock={pick} defaultQty={surplusUnits(pick)} onClose={() => setPick(null)} />}
    </>
  );
}
