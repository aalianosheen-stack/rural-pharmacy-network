// Home: today's numbers, what needs action, and two charts.
import { AlertTriangle, ArrowRight, Clock, PackageX, Recycle, Truck } from 'lucide-react';
import { useApp } from '../store';
import { Badge, Bars, Button, Card, StatusBadge, cx } from '../components/ui';
import VillageScene from '../components/Scene';
import { CountUp, Ring, Sparkline } from '../components/extras';
import { available, daysLeft, formatPKR, kpis, surplusUnits, weeklyTransfers } from '../lib/logic';

export default function Dashboard() {
  const { data, me, t, ur, go } = useApp();
  const dark = data.settings.theme === 'dark' || (data.settings.theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
  const store = data.pharmacies.find((p) => p.id === me)!;
  const net = kpis(data, null);
  const mine = kpis(data, me);
  const weeks = weeklyTransfers(data, 8);
  const med = (id: string) => data.medicines.find((m) => m.id === id)!;
  const myStock = data.stock.filter((s) => s.pharmacyId === me);
  const incoming = data.requests.filter((r) => r.supplierId === me && r.status === 'pending');
  const out = myStock.filter((s) => available(s) === 0);
  const risk = myStock.filter((s) => surplusUnits(s) > 0).sort((a, b) => surplusUnits(b) * med(b.medicineId).unitPrice - surplusUnits(a) * med(a.medicineId).unitPrice);

  const buckets = [30, 60, 90, 180].map((lim, i, arr) => {
    const lo = i === 0 ? 0 : arr[i - 1];
    return myStock
      .filter((s) => { const d = daysLeft(s.expiry); return d > lo && d <= lim; })
      .reduce((a, s) => a + available(s) * med(s.medicineId).unitPrice, 0);
  });

  const hour = new Date().getHours();
  const greet = hour < 12 ? t('goodMorning') : hour < 17 ? t('goodAfternoon') : t('goodEvening');

  return (
    <>
      {/* Hero: the village at golden hour (night scene in dark mode) */}
      <section className="relative overflow-hidden rounded-[28px] shadow-card">
        <VillageScene variant="banner" night={dark} className="absolute inset-0 h-full w-full" />
        <div className="absolute inset-0 bg-gradient-to-r from-black/65 via-black/30 to-transparent rtl:bg-gradient-to-l" />
        <div className="relative flex min-h-[230px] flex-col justify-end gap-4 p-5 text-cream sm:min-h-[260px] sm:flex-row sm:items-end sm:justify-between sm:p-7">
          <div>
            <p className="text-sm font-semibold text-amber">{ur ? store.villageUr : store.village} · {new Date().toLocaleDateString(ur ? 'ur-PK' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
            <h1 className="mt-1 text-[clamp(28px,4vw,44px)] font-extrabold leading-[1.05] tracking-tight [text-wrap:balance] drop-shadow">{greet}, {store.owner.split(' ')[0]}</h1>
            <p className="mt-1 text-cream/85">{ur ? store.nameUr : store.name}</p>
            <Button tone="amber" className="mt-4" onClick={() => go('search')}>{t('findMedicine')} <ArrowRight size={16} className="rtl:rotate-180" /></Button>
          </div>
          <div className="hidden rounded-3xl bg-black/30 p-3 backdrop-blur sm:block">
            <Ring pct={net.fillRate} size={132} label={`${net.fillRate}%`} sub={t('health')} />
          </div>
        </div>
      </section>

      {/* Hero numbers */}
      <section className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label={t('kTransfers')} value={<CountUp value={net.completed} />} sub={t('kTransfersSub')} spark={weeks} />
        <Stat label={t('kFill')} value={<CountUp value={net.fillRate} format={(v) => `${Math.round(v)}%`} />} sub={t('kFillSub')} />
        <Stat label={t('kResponse')} value={<CountUp value={net.avgResponseMin} format={(v) => `${Math.round(v)} ${t('min')}`} />} sub={t('kResponseSub')} />
        <Stat label={t('kMoved')} value={<CountUp value={net.pkrMoved} format={formatPKR} />} sub={t('kMovedSub')} accent />
      </section>

      {/* Needs action */}
      <section className="mt-6 grid gap-3 lg:grid-cols-3">
        <ActionCard icon={<Truck size={20} />} tone="amber" title={t('aIncoming')} count={incoming.length} text={incoming[0] ? `${incoming[0].qty} × ${med(incoming[0].medicineId).name}` : t('aNone')} cta={t('aReview')} onClick={() => go('requests')} />
        <ActionCard icon={<PackageX size={20} />} tone="red" title={t('aOut')} count={out.length} text={out.slice(0, 2).map((s) => med(s.medicineId).name).join(', ') || t('aNone')} cta={t('findInNetwork')} onClick={() => go('search', out[0]?.medicineId)} />
        <ActionCard icon={<Recycle size={20} />} tone="green" title={t('aRisk')} count={risk.length} text={`${formatPKR(mine.atRiskPkr)} ${t('aRiskText')}`} cta={t('aShare')} onClick={() => go('exchange')} />
      </section>

      <section className="mt-6 grid gap-4 lg:grid-cols-5">
        <Card className="p-5 lg:col-span-3">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div>
              <h2 className="font-bold">{t('cWeekly')}</h2>
              <p className="text-sm text-slate-500">{t('cWeeklySub')}</p>
            </div>
            <Badge>{weeks.reduce((a, b) => a + b, 0)} {t('total')}</Badge>
          </div>
          <Bars values={weeks} labels={weeks.map((_, i) => (i === weeks.length - 1 ? t('now') : `-${weeks.length - 1 - i}${t('wShort')}`))} />
        </Card>
        <Card className="p-5 lg:col-span-2">
          <h2 className="font-bold">{t('cExpiry')}</h2>
          <p className="mb-4 text-sm text-slate-500">{t('cExpirySub')}</p>
          <div className="space-y-3">
            {buckets.map((v, i) => {
              const max = Math.max(1, ...buckets);
              const lbl = [`0–30 ${t('daysShort')}`, `31–60 ${t('daysShort')}`, `61–90 ${t('daysShort')}`, `91–180 ${t('daysShort')}`][i];
              return (
                <div key={lbl}>
                  <div className="mb-1 flex justify-between text-sm"><span>{lbl}</span><span className="font-semibold tabular-nums">{formatPKR(v)}</span></div>
                  <div className="h-3 overflow-hidden rounded-full bg-brand-50 dark:bg-night-3">
                    <div className={i === 0 ? 'h-full rounded-full bg-red-500' : i === 1 ? 'h-full rounded-full bg-amber' : 'h-full rounded-full bg-brand dark:bg-brand-100'} style={{ width: `${(v / max) * 100}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
          {risk[0] && (
            <p className="mt-5 flex gap-2 rounded-xl bg-amber-100/60 p-3 text-sm dark:bg-[#2a2410]">
              <AlertTriangle size={18} className="shrink-0 text-amber-600" />
              <span>{t('tipRisk').replace('{n}', String(surplusUnits(risk[0]))).replace('{m}', med(risk[0].medicineId).name)}</span>
            </p>
          )}
        </Card>
      </section>

      <Card className="mt-6 p-5">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-bold">{t('recent')}</h2>
          <Button tone="ghost" size="sm" onClick={() => go('requests')}>{t('seeAll')}</Button>
        </div>
        <ul className="divide-y divide-brand-100/70 dark:divide-night-3">
          {data.requests.filter((r) => r.requesterId === me || r.supplierId === me).slice(0, 5).map((r) => {
            const other = data.pharmacies.find((p) => p.id === (r.requesterId === me ? r.supplierId : r.requesterId))!;
            return (
              <li key={r.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-3 text-sm">
                <span className="font-mono text-xs text-slate-500">{r.code}</span>
                <span className="min-w-0 flex-1 font-semibold">{r.qty} × {med(r.medicineId).name}</span>
                <span className="text-slate-500">{r.requesterId === me ? '←' : '→'} {ur ? other.nameUr : other.name}</span>
                <StatusBadge s={r.status} />
                <span className="flex items-center gap-1 text-xs text-slate-500"><Clock size={12} />{new Date(r.createdAt).toLocaleDateString(ur ? 'ur-PK' : 'en-GB', { day: 'numeric', month: 'short' })}</span>
              </li>
            );
          })}
        </ul>
      </Card>
      <p className="mt-4 text-xs text-slate-500">{t('demoData')}</p>
    </>
  );
}

function Stat({ label, value, sub, accent, spark }: { label: string; value: React.ReactNode; sub: string; accent?: boolean; spark?: number[] }) {
  return (
    <Card className={accent ? 'relative overflow-hidden border-0 bg-brand p-5 text-cream dark:bg-brand' : cx('relative overflow-hidden p-5', spark && 'pb-12')}>
      <p className={accent ? 'text-sm text-cream/80' : 'text-sm text-slate-500 dark:text-slate-400'}>{label}</p>
      <p className="mt-1 text-[clamp(24px,3vw,34px)] font-extrabold leading-none tracking-tight">{value}</p>
      <p className={accent ? 'mt-2 text-xs text-cream/70' : 'mt-2 text-xs text-slate-500'}>{sub}</p>
      {spark && <Sparkline values={spark} className="absolute inset-x-0 bottom-0 h-9 w-full text-brand dark:text-amber" />}
      {accent && <svg className="absolute -end-6 -top-6 h-24 w-24 text-amber opacity-30" viewBox="0 0 40 40" aria-hidden><path d="M20 4v32M4 20h32" stroke="currentColor" strokeWidth="6" strokeLinecap="round" /></svg>}
    </Card>
  );
}

function ActionCard({ icon, title, count, text, cta, onClick, tone }: { icon: React.ReactNode; title: string; count: number; text: string; cta: string; onClick: () => void; tone: 'amber' | 'red' | 'green' }) {
  const ring = { amber: 'bg-amber-100 text-[#7a4a00]', red: 'bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-300', green: 'bg-brand-50 text-brand dark:bg-brand-900 dark:text-brand-100' }[tone];
  return (
    <Card className="flex flex-col p-5">
      <div className="flex items-center gap-3">
        <span className={`grid h-11 w-11 place-items-center rounded-xl ${ring}`}>{icon}</span>
        <div className="flex-1">
          <p className="font-bold">{title}</p>
          <p className="line-clamp-1 text-sm text-slate-500">{text}</p>
        </div>
        <span className="text-3xl font-extrabold tabular-nums">{count}</span>
      </div>
      <Button tone="soft" size="sm" className="mt-4 self-start" onClick={onClick}>{cta} <ArrowRight size={15} className="rtl:rotate-180" /></Button>
    </Card>
  );
}
