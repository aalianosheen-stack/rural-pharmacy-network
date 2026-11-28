// Impact: what my store has done for the village — badges, patients helped, money saved,
// and a one-tap Friday WhatsApp report (the pilot's weekly update).
import { Award, Copy, HeartHandshake, MessageCircle, Recycle, Timer, Users, Zap, Sparkles, ShieldCheck } from 'lucide-react';
import { useApp } from '../store';
import { Badge, Button, Card, Meter, PageHead, cx } from '../components/ui';
import { CountUp } from '../components/extras';
import { expiryLevel, formatPKR } from '../lib/logic';
import type { Key } from '../i18n';

const DAY = 86_400_000;

export default function Impact() {
  const { data, me, t, ur, toast } = useApp();
  const store = data.pharmacies.find((p) => p.id === me)!;
  const done = data.requests.filter((r) => r.status === 'completed' && (r.supplierId === me || r.requesterId === me));
  const supplied = done.filter((r) => r.supplierId === me);
  const received = done.filter((r) => r.requesterId === me);
  const helpedStores = new Set(supplied.map((r) => r.requesterId)).size;
  const fromStores = new Set(received.map((r) => r.supplierId)).size;
  const responses = data.requests
    .filter((r) => r.supplierId === me)
    .map((r) => { const a = r.history.find((h) => h.status === 'accepted' || h.status === 'declined'); return a ? (new Date(a.at).getTime() - new Date(r.createdAt).getTime()) / 60_000 : null; })
    .filter((x): x is number => x !== null);
  const avgResp = responses.length ? Math.round(responses.reduce((a, b) => a + b, 0) / responses.length) : 0;
  const expiredLines = data.stock.filter((s) => s.pharmacyId === me && expiryLevel(s.expiry) === 'expired').length;
  const value = supplied.reduce((a, r) => a + r.qty * r.unitPrice, 0);

  const badges: { key: Key; icon: React.ReactNode; have: number; need: number }[] = [
    { key: 'bFirst', icon: <Sparkles size={20} />, have: supplied.length, need: 1 },
    { key: 'bNeighbour', icon: <HeartHandshake size={20} />, have: helpedStores, need: 3 },
    { key: 'bFast', icon: <Zap size={20} />, have: responses.length && avgResp <= 30 ? 1 : 0, need: 1 },
    { key: 'bHero', icon: <Recycle size={20} />, have: supplied.length, need: 5 },
    { key: 'bBuilder', icon: <Users size={20} />, have: fromStores, need: 3 },
    { key: 'bClean', icon: <ShieldCheck size={20} />, have: expiredLines === 0 ? 1 : 0, need: 1 },
  ];

  // Last 7 days, for the Friday report.
  const since = Date.now() - 7 * DAY;
  const week = done.filter((r) => new Date(r.updatedAt).getTime() >= since);
  const wkSup = week.filter((r) => r.supplierId === me);
  const wkRec = week.filter((r) => r.requesterId === me);
  const wkValue = week.reduce((a, r) => a + r.qty * r.unitPrice, 0);
  const report = ur
    ? `📋 ہفتہ وار رپورٹ — ${store.nameUr}\nدیے گئے آرڈر: ${wkSup.length}\nلیے گئے آرڈر: ${wkRec.length}\nکل مالیت: ${formatPKR(wkValue)}\nاوسط جواب: ${avgResp} منٹ\nمریض کا کوئی ڈیٹا شامل نہیں۔ مقامی مسائل کا مقامی حل۔`
    : `📋 Weekly update — ${store.name} (${store.village})\nSupplied to neighbours: ${wkSup.length}\nReceived from neighbours: ${wkRec.length}\nStock value shared: ${formatPKR(wkValue)}\nAverage response: ${avgResp} min\nNo patient data included. Local problems, local solutions.`;
  const wa = `https://wa.me/?text=${encodeURIComponent(report)}`;

  return (
    <>
      <PageHead title={t('navImpact')} sub={t('impactSub')} />
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Big icon={<HeartHandshake />} label={t('iPatients')} value={done.length} sub={t('iPatientsSub')} accent />
        <Big icon={<Users />} label={t('iStores')} value={helpedStores} sub={t('iStoresSub')} />
        <Big icon={<Recycle />} label={t('iValue')} value={value} fmt={formatPKR} sub={t('iValueSub')} />
        <Big icon={<Timer />} label={t('kResponse')} value={avgResp} fmt={(v) => `${Math.round(v)} ${t('min')}`} sub={t('iRespSub')} />
      </section>

      <Card className="mt-5 p-5">
        <h2 className="flex items-center gap-2 font-bold"><Award size={19} className="text-amber" />{t('badges')}</h2>
        <p className="mb-4 text-sm text-slate-500">{t('badgesSub')}</p>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {badges.map((b) => {
            const got = b.have >= b.need;
            return (
              <div key={b.key} className={cx('flex items-center gap-3 rounded-2xl border-2 p-3', got ? 'border-amber bg-amber-100/50 dark:bg-[#2a2410]' : 'border-dashed border-brand-100 dark:border-night-3')}>
                <span className={cx('grid h-12 w-12 shrink-0 place-items-center rounded-full', got ? 'bg-amber text-charcoal shadow-[0_0_0_4px_rgba(242,169,59,.25)]' : 'bg-brand-50 text-slate-400 dark:bg-night-3')}>{b.icon}</span>
                <div className="min-w-0 flex-1">
                  <p className="font-bold">{t(b.key)}</p>
                  <p className="text-xs text-slate-500">{t((b.key + 'D') as Key)}</p>
                  {!got && <div className="mt-1.5 flex items-center gap-2"><Meter pct={(b.have / b.need) * 100} tone="amber" /><span className="text-[11px] tabular-nums text-slate-500">{Math.min(b.have, b.need)}/{b.need}</span></div>}
                </div>
                {got && <Badge tone="amber">{t('earned')}</Badge>}
              </div>
            );
          })}
        </div>
      </Card>

      <Card className="mt-5 grid gap-5 p-5 md:grid-cols-[1fr_1.1fr]">
        <div>
          <h2 className="flex items-center gap-2 font-bold"><MessageCircle size={19} className="text-[#1f8f4e]" />{t('fridayTitle')}</h2>
          <p className="mt-1 text-sm text-slate-500">{t('fridaySub')}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <a href={wa} target="_blank" rel="noopener noreferrer" className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#1f8f4e] px-4 font-semibold text-white hover:brightness-110"><MessageCircle size={17} />{t('sendWhatsApp')}</a>
            <Button tone="soft" onClick={async () => { try { await navigator.clipboard.writeText(report); toast(t('copied')); } catch { toast(t('errCopy'), 'err'); } }}><Copy size={16} />{t('copy')}</Button>
          </div>
        </div>
        <pre className="whitespace-pre-wrap rounded-2xl bg-[#e7f6e9] p-4 font-sans text-sm leading-relaxed text-charcoal shadow-inner dark:bg-[#123222] dark:text-cream" dir={ur ? 'rtl' : 'ltr'}>{report}</pre>
      </Card>
      <p className="mt-4 text-xs text-slate-500">{t('demoData')}</p>
    </>
  );
}

function Big({ icon, label, value, sub, fmt, accent }: { icon: React.ReactNode; label: string; value: number; sub: string; fmt?: (v: number) => string; accent?: boolean }) {
  return (
    <Card className={accent ? 'relative overflow-hidden border-0 bg-brand p-5 text-cream dark:bg-brand' : 'p-5'}>
      <span className={accent ? 'text-amber' : 'text-brand dark:text-amber'}>{icon}</span>
      <p className={cx('mt-2 text-sm', accent ? 'text-cream/80' : 'text-slate-500')}>{label}</p>
      <p className="text-[clamp(24px,3vw,32px)] font-extrabold leading-tight"><CountUp value={value} format={fmt} /></p>
      <p className={cx('mt-1 text-xs', accent ? 'text-cream/70' : 'text-slate-500')}>{sub}</p>
    </Card>
  );
}
