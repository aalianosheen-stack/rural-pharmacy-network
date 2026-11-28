// The "Request transfer" dialog, used from Search, Exchange and Insights.
import { useState } from 'react';
import { Send, ShieldCheck } from 'lucide-react';
import { useApp } from '../store';
import { available, daysLeft, distanceKm, formatPKR } from '../lib/logic';
import { Button, Field, Modal, cx, inputCls } from './ui';
import type { StockItem } from '../types';

export default function RequestModal({ stock, defaultQty, onClose }: { stock: StockItem; defaultQty: number; onClose: () => void }) {
  const { data, me, t, ur, createRequest, go } = useApp();
  const m = data.medicines.find((x) => x.id === stock.medicineId)!;
  const sup = data.pharmacies.find((p) => p.id === stock.pharmacyId)!;
  const mine = data.pharmacies.find((p) => p.id === me)!;
  const max = available(stock);
  const [qty, setQty] = useState(Math.min(max, Math.max(1, defaultQty)));
  const [urgency, setUrgency] = useState<'normal' | 'urgent'>('normal');
  const [assistant, setAssistant] = useState('');
  const [note, setNote] = useState('');
  const [err, setErr] = useState('');

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (/\b(patient|cnic|\d{5}-\d{7}-\d)\b/i.test(note)) return setErr(t('errPatient'));
    const e2 = createRequest({ stockId: stock.id, qty, urgency, note, assistantName: assistant });
    if (e2) return setErr(e2);
    onClose();
    go('requests', 'outgoing');
  };

  return (
    <Modal open onClose={onClose} title={t('requestTransfer')}>
      <form onSubmit={submit} className="space-y-4" noValidate>
        <div className="rounded-2xl bg-brand-50 p-4 text-sm dark:bg-night-3">
          <p className="text-base font-bold">{m.name}</p>
          <p className="text-slate-600 dark:text-slate-300">{t('from')} {ur ? sup.nameUr : sup.name} · {distanceKm(mine, sup)} km · {t('batch')} {stock.batch} · {daysLeft(stock.expiry)} {t('daysShort')}</p>
        </div>
        <Field label={`${t('quantity')} (${t('max')} ${max})`}>
          <div className="flex items-center gap-2">
            <Button type="button" tone="soft" onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label="−">−</Button>
            <input type="number" className={cx(inputCls, 'text-center font-bold')} value={qty} min={1} max={max} onChange={(e) => setQty(Math.floor(Number(e.target.value) || 0))} />
            <Button type="button" tone="soft" onClick={() => setQty((q) => Math.min(max, q + 1))} aria-label="+">+</Button>
          </div>
        </Field>
        <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label={t('urgency')}>
          {(['normal', 'urgent'] as const).map((u) => (
            <button type="button" key={u} role="radio" aria-checked={urgency === u} onClick={() => setUrgency(u)} className={cx('h-11 rounded-xl border-2 font-semibold', urgency === u ? (u === 'urgent' ? 'border-amber bg-amber-100 text-charcoal' : 'border-brand bg-brand-50 text-brand') : 'border-brand-100 dark:border-night-3')}>
              {t(u === 'urgent' ? 'urgent' : 'normal')}
            </button>
          ))}
        </div>
        <Field label={t('assistantName')} hint={t('assistantHint')}><input className={inputCls} value={assistant} maxLength={40} onChange={(e) => setAssistant(e.target.value)} placeholder="Kamran" /></Field>
        <Field label={t('noteOptional')} hint={t('noteHint')}><textarea className={cx(inputCls, 'h-20 py-2')} value={note} maxLength={200} onChange={(e) => setNote(e.target.value)} /></Field>
        <p className="flex items-center justify-between rounded-xl border border-brand-100 p-3 text-sm dark:border-night-3"><span>{t('estValue')}</span><b className="tabular-nums">{formatPKR(qty * m.unitPrice)}</b></p>
        <p className="flex gap-2 text-xs text-slate-500"><ShieldCheck size={16} className="shrink-0 text-brand" />{t('requestRules')}</p>
        {err && <p role="alert" className="text-sm font-semibold text-red-600">{err}</p>}
        <div className="flex justify-end gap-2">
          <Button type="button" tone="ghost" onClick={onClose}>{t('cancel')}</Button>
          <Button disabled={max < 1}><Send size={16} className="rtl:-scale-x-100" />{t('sendRequest')}</Button>
        </div>
      </form>
    </Modal>
  );
}
