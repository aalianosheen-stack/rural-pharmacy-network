// Requests: incoming (others asking me) and outgoing (my asks), with a step tracker and safe hand-over.
import { useState } from 'react';
import { Check, KeyRound, MessageCircle, PackageCheck, Truck, X } from 'lucide-react';
import { useApp } from '../store';
import { Badge, Button, Card, Empty, Field, Modal, PageHead, StatusBadge, cx, inputCls } from '../components/ui';
import { nextActions, formatPKR } from '../lib/logic';
import { timeAgo } from '../App';
import { QR } from '../components/extras';
import type { RequestStatus, TransferRequest } from '../types';
import type { Key } from '../i18n';

type Tab = 'incoming' | 'outgoing' | 'history';
const STEPS: RequestStatus[] = ['pending', 'accepted', 'ready', 'completed'];

export default function Requests() {
  const { data, me, t, focus } = useApp();
  const [tab, setTab] = useState<Tab>(() => focus === 'outgoing' ? 'outgoing' : (data.requests.some((r) => r.supplierId === me && r.status === 'pending') ? 'incoming' : 'outgoing'));
  const live = (r: TransferRequest) => ['pending', 'accepted', 'ready'].includes(r.status);
  const lists: Record<Tab, TransferRequest[]> = {
    incoming: data.requests.filter((r) => r.supplierId === me && live(r)),
    outgoing: data.requests.filter((r) => r.requesterId === me && live(r)),
    history: data.requests.filter((r) => (r.supplierId === me || r.requesterId === me) && !live(r)),
  };
  const list = lists[tab];
  return (
    <>
      <PageHead title={t('navRequests')} sub={t('requestsSub')} />
      <div className="mb-4 flex gap-1 rounded-2xl bg-white p-1 shadow-card dark:bg-night-2" role="tablist">
        {(['incoming', 'outgoing', 'history'] as Tab[]).map((x) => (
          <button key={x} role="tab" aria-selected={tab === x} onClick={() => setTab(x)} className={cx('flex h-11 flex-1 items-center justify-center gap-2 rounded-xl text-sm font-bold', tab === x ? 'bg-brand text-cream' : 'text-slate-600 hover:bg-brand-50 dark:text-slate-300 dark:hover:bg-night-3')}>
            {t(('tab_' + x) as Key)}
            <span className={cx('rounded-full px-2 text-xs', tab === x ? 'bg-amber text-charcoal' : 'bg-brand-50 dark:bg-night-3')}>{lists[x].length}</span>
          </button>
        ))}
      </div>
      {list.length === 0 ? (
        <Card><Empty icon={<Truck />} title={t('emptyRequests')} text={t(tab === 'outgoing' ? 'emptyOutText' : 'emptyInText')} /></Card>
      ) : (
        <div className="space-y-3">{list.slice(0, 40).map((r) => <RequestCard key={r.id} r={r} />)}</div>
      )}
    </>
  );
}

function RequestCard({ r }: { r: TransferRequest }) {
  const { data, me, t, ur, advance, toast } = useApp();
  const [declineOpen, setDeclineOpen] = useState(false);
  const [handOpen, setHandOpen] = useState(false);
  const m = data.medicines.find((x) => x.id === r.medicineId)!;
  const iAmSupplier = r.supplierId === me;
  const other = data.pharmacies.find((p) => p.id === (iAmSupplier ? r.requesterId : r.supplierId))!;
  const acts = nextActions(r, me!);
  const stepIdx = STEPS.indexOf(r.status);
  const run = (to: RequestStatus, opts?: { note?: string; code?: string }) => {
    const e = advance(r.id, to, opts);
    if (e) toast(e, 'err');
    return e;
  };
  const wa = `https://wa.me/?text=${encodeURIComponent(`${r.code}: please collect ${r.qty} × ${m.name} from ${other.name}, ${other.village}. Pickup code: ${r.pickupCode}`)}`;

  return (
    <Card className="p-5">
      <div className="flex flex-wrap items-start gap-3">
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-xs text-slate-500">{r.code}</span>
            <StatusBadge s={r.status} />
            {r.urgency === 'urgent' && <Badge tone="red">{t('urgent')}</Badge>}
          </p>
          <p className="mt-1 text-lg font-bold">{r.qty} × {m.name}</p>
          <p className="text-sm text-slate-500">{iAmSupplier ? t('requestedBy') : t('suppliedBy')} <b className="text-charcoal dark:text-cream">{ur ? other.nameUr : other.name}</b> · {ur ? other.villageUr : other.village} · {timeAgo(r.createdAt, ur)}</p>
          {r.note && <p className="mt-2 rounded-xl bg-cream px-3 py-2 text-sm dark:bg-night-3">“{r.note}”</p>}
        </div>
        <p className="text-end text-sm"><b className="block text-lg tabular-nums">{formatPKR(r.qty * r.unitPrice)}</b><span className="text-slate-500">{t('value')}</span></p>
      </div>

      {/* step tracker */}
      {stepIdx >= 0 && (
        <ol className="mt-4 grid grid-cols-4 gap-1" aria-label={t('progress')}>
          {STEPS.map((s, i) => (
            <li key={s} className="text-center">
              <div className={cx('h-1.5 rounded-full', i <= stepIdx ? 'bg-brand dark:bg-amber' : 'bg-brand-50 dark:bg-night-3')} />
              <span className={cx('mt-1.5 block text-[11px] font-semibold', i <= stepIdx ? 'text-brand dark:text-amber' : 'text-slate-400')}>{t(('step_' + s) as Key)}</span>
            </li>
          ))}
        </ol>
      )}

      {/* requester sees the pickup code to give their assistant */}
      {!iAmSupplier && (r.status === 'accepted' || r.status === 'ready') && (
        <div className="mt-4 flex flex-wrap items-center gap-3 rounded-2xl bg-amber-100/70 p-4 dark:bg-[#2a2410]">
          <QR text={`RPN|${r.code}|${r.pickupCode}`} size={96} label={`${t('pickupCode')} QR`} />
          <div className="min-w-[180px] flex-1 text-sm">
            <p className="flex items-center gap-2 font-bold"><KeyRound size={16} className="text-[#7a4a00] dark:text-amber" />{t('pickupCode')}: <span className="font-mono text-xl tracking-[.3em]">{r.pickupCode}</span></p>
            <p className="text-slate-600 dark:text-slate-300">{t('pickupCodeHint').replace('{a}', r.assistantName)}</p>
          </div>
          <a href={wa} target="_blank" rel="noopener noreferrer" className="inline-flex h-9 items-center gap-2 rounded-xl bg-[#1f8f4e] px-3 text-sm font-semibold text-white"><MessageCircle size={16} />WhatsApp</a>
        </div>
      )}

      {acts.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-2">
          {acts.includes('accepted') && <Button onClick={() => run('accepted')}><Check size={16} />{t('accept')}</Button>}
          {acts.includes('ready') && <Button onClick={() => run('ready')}><PackageCheck size={16} />{t('markReady')}</Button>}
          {acts.includes('completed') && <Button tone="amber" onClick={() => setHandOpen(true)}><KeyRound size={16} />{t('confirmHandover')}</Button>}
          {acts.includes('declined') && <Button tone="ghost" onClick={() => setDeclineOpen(true)}><X size={16} />{t('decline')}</Button>}
          {acts.includes('cancelled') && <Button tone="ghost" onClick={() => run('cancelled')}><X size={16} />{t('cancelRequest')}</Button>}
        </div>
      )}
      {iAmSupplier && r.status === 'ready' && <p className="mt-2 text-xs text-slate-500">{t('handoverHint')}</p>}

      <details className="mt-3 text-sm">
        <summary className="cursor-pointer font-semibold text-brand dark:text-amber">{t('timeline')}</summary>
        <ul className="mt-2 space-y-1.5 border-s-2 border-brand-100 ps-4 dark:border-night-3">
          {r.history.map((h, i) => (
            <li key={i} className="text-slate-600 dark:text-slate-300">
              <b>{t(('s_' + h.status) as Key)}</b> · {new Date(h.at).toLocaleString(ur ? 'ur-PK' : 'en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
              {h.note && <span className="text-slate-500"> — {h.note}</span>}
            </li>
          ))}
        </ul>
      </details>

      <DeclineModal open={declineOpen} onClose={() => setDeclineOpen(false)} onDecline={(n) => { if (!run('declined', { note: n })) setDeclineOpen(false); }} />
      <HandoverModal open={handOpen} onClose={() => setHandOpen(false)} assistant={r.assistantName} onConfirm={(code) => !run('completed', { code, note: `Collected by ${r.assistantName}` }) && setHandOpen(false)} />
    </Card>
  );
}

function DeclineModal({ open, onClose, onDecline }: { open: boolean; onClose: () => void; onDecline: (note: string) => void }) {
  const { t } = useApp();
  const reasons = [t('dr1'), t('dr2'), t('dr3')];
  const [n, setN] = useState(reasons[0]);
  return (
    <Modal open={open} onClose={onClose} title={t('decline')}>
      <div className="space-y-2">
        {reasons.map((x) => (
          <button key={x} onClick={() => setN(x)} className={cx('flex h-11 w-full items-center rounded-xl border-2 px-3 text-start text-sm font-semibold', n === x ? 'border-brand bg-brand-50 text-brand' : 'border-brand-100 dark:border-night-3')}>{x}</button>
        ))}
      </div>
      <div className="mt-5 flex justify-end gap-2">
        <Button tone="ghost" onClick={onClose}>{t('cancel')}</Button>
        <Button tone="danger" onClick={() => onDecline(n)}>{t('decline')}</Button>
      </div>
    </Modal>
  );
}

function HandoverModal({ open, onClose, assistant, onConfirm }: { open: boolean; onClose: () => void; assistant: string; onConfirm: (code: string) => void }) {
  const { t } = useApp();
  const [code, setCode] = useState('');
  return (
    <Modal open={open} onClose={onClose} title={t('confirmHandover')}>
      <form onSubmit={(e) => { e.preventDefault(); onConfirm(code); }}>
        <p className="mb-4 text-sm text-slate-600 dark:text-slate-300">{t('handoverText').replace('{a}', assistant)}</p>
        <Field label={t('pickupCode')}>
          <input className={cx(inputCls, 'h-14 text-center font-mono text-3xl tracking-[.5em]')} inputMode="numeric" maxLength={4} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} autoComplete="off" />
        </Field>
        <div className="mt-5 flex justify-end gap-2">
          <Button type="button" tone="ghost" onClick={onClose}>{t('cancel')}</Button>
          <Button tone="amber" disabled={code.length !== 4}>{t('confirm')}</Button>
        </div>
      </form>
    </Modal>
  );
}
