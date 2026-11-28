// Smart Insights: reorder advice, a demand forecast, and expiry risk — all worked out on this device.
import { useState } from 'react';
import { Brain, HandCoins, TrendingDown, TrendingUp } from 'lucide-react';
import { useApp } from '../store';
import { Badge, Bars, Button, Card, Empty, Field, PageHead, inputCls } from '../components/ui';
import RequestModal from '../components/RequestModal';
import { available, daysLeft, forecast, formatPKR, reorderTips, surplusUnits, weeklyDemand } from '../lib/logic';
import type { StockItem } from '../types';

export default function Insights() {
  const { data, me, t, ur } = useApp();
  const tips = reorderTips(data, me!);
  const myStock = data.stock.filter((s) => s.pharmacyId === me && daysLeft(s.expiry) > 0);
  const med = (id: string) => data.medicines.find((m) => m.id === id)!;
  const [sel, setSel] = useState(myStock[0]?.id ?? '');
  const [pick, setPick] = useState<{ s: StockItem; q: number } | null>(null);
  const item = myStock.find((s) => s.id === sel) ?? myStock[0];
  const hist = item ? weeklyDemand(item) : [];
  const fc = forecast(hist, 4);
  const need4w = fc.next.reduce((a, b) => a + b, 0);
  const risk = myStock
    .map((s) => ({ s, units: surplusUnits(s), pkr: surplusUnits(s) * med(s.medicineId).unitPrice }))
    .filter((x) => x.units > 0)
    .sort((a, b) => b.pkr - a.pkr)
    .slice(0, 6);
  const totalSaving = tips.reduce((a, x) => a + x.saving, 0);

  return (
    <>
      <PageHead title={t('navInsights')} sub={t('insightsSub')} />

      <Card className="p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-bold">{t('reorderTitle')}</h2>
            <p className="text-sm text-slate-500">{t('reorderSub')}</p>
          </div>
          {totalSaving > 0 && <Badge tone="amber"><HandCoins size={12} />{t('canSave')} {formatPKR(totalSaving)}</Badge>}
        </div>
        {tips.length === 0 ? (
          <Empty icon={<Brain />} title={t('allGood')} />
        ) : (
          <ul className="divide-y divide-brand-100/70 dark:divide-night-3">
            {tips.map((x) => (
              <li key={x.stock.id} className="flex flex-wrap items-center gap-3 py-3">
                <div className="min-w-0 flex-1">
                  <p className="font-bold">{x.medicine.name}</p>
                  <p className="text-sm text-slate-500">
                    {available(x.stock)} {t('left')} · {Number.isFinite(x.cover) ? `${Math.floor(x.cover)} ${t('daysCover')}` : '—'} · {t('suggest')} {x.suggestQty}
                  </p>
                </div>
                {x.networkMatch ? (
                  <Button size="sm" onClick={() => setPick({ s: x.networkMatch!.stock, q: x.suggestQty })}>
                    {t('borrowFrom')} {ur ? x.networkMatch.pharmacy.nameUr : x.networkMatch.pharmacy.name} · {formatPKR(x.saving)}
                  </Button>
                ) : (
                  <Badge tone="gray">{t('orderDistributor')}</Badge>
                )}
              </li>
            ))}
          </ul>
        )}
      </Card>

      <div className="mt-4 grid gap-4 lg:grid-cols-5">
        <Card className="p-5 lg:col-span-3">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="font-bold">{t('forecastTitle')}</h2>
              <p className="text-sm text-slate-500">{t('forecastSub')}</p>
            </div>
            <div className="w-full sm:w-60">
              <Field label={t('medicine')}>
                <select className={inputCls} value={item?.id ?? ''} onChange={(e) => setSel(e.target.value)}>
                  {myStock.map((s) => <option key={s.id} value={s.id}>{med(s.medicineId).name} · {s.batch}</option>)}
                </select>
              </Field>
            </div>
          </div>
          {item && (
            <>
              <Bars values={[...hist, ...fc.next]} labels={[...hist.map((_, i) => `W${i + 1}`), ...fc.next.map((_, i) => `+${i + 1}`)]} highlightFrom={hist.length} />
              <div className="mt-4 flex flex-wrap items-center gap-3 text-sm">
                <Badge tone={fc.slope >= 0 ? 'amber' : 'green'}>{fc.slope >= 0 ? <TrendingUp size={12} /> : <TrendingDown size={12} />}{fc.slope >= 0 ? t('rising') : t('falling')}</Badge>
                <span>{t('next4w')}: <b>{Math.round(need4w)}</b> · {t('youHave')} <b>{available(item)}</b></span>
                {need4w > available(item) && <Badge tone="red">{t('shortBy')} {Math.ceil(need4w - available(item))}</Badge>}
              </div>
            </>
          )}
        </Card>

        <Card className="p-5 lg:col-span-2">
          <h2 className="font-bold">{t('riskTitle')}</h2>
          <p className="mb-3 text-sm text-slate-500">{t('riskSub')}</p>
          {risk.length === 0 ? <p className="text-sm text-slate-500">{t('allGood')}</p> : (
            <ul className="space-y-3">
              {risk.map(({ s, units, pkr }) => (
                <li key={s.id} className="text-sm">
                  <div className="flex justify-between gap-2"><b>{med(s.medicineId).name}</b><span className="tabular-nums">{formatPKR(pkr)}</span></div>
                  <p className="text-slate-500">{units} {t('wontSell')} · {daysLeft(s.expiry)} {t('daysShort')}</p>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <Card className="mt-4 p-5">
        <h2 className="flex items-center gap-2 font-bold"><Brain size={18} className="text-brand dark:text-amber" />{t('howTitle')}</h2>
        <ul className="mt-2 list-disc space-y-1 ps-5 text-sm text-slate-600 dark:text-slate-300">
          <li>{t('how1')}</li><li>{t('how2')}</li><li>{t('how3')}</li><li>{t('how4')}</li>
        </ul>
      </Card>
      {pick && <RequestModal stock={pick.s} defaultQty={pick.q} onClose={() => setPick(null)} />}
    </>
  );
}
