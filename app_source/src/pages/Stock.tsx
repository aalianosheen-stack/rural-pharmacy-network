// My Stock: every batch on my shelves, with expiry colours, filters, add / edit / remove and CSV export.
import { useMemo, useState } from 'react';
import { Copy, Download, FileUp, Lock, Pencil, Plus, Search, Trash2, Boxes, CheckCircle2, AlertCircle } from 'lucide-react';
import { useApp } from '../store';
import { Badge, Button, Card, Empty, ExpiryBadge, Field, Modal, PageHead, cx, inputCls } from '../components/ui';
import { available, csvCell, CSV_TEMPLATE, daysLeft, expiryLevel, isShareable, parseStockCsv, saveTextFile, surplusUnits, type CsvResult } from '../lib/logic';
import type { StockItem } from '../types';
import type { Key } from '../i18n';

type Filter = 'all' | 'low' | 'expiring' | 'expired' | 'locked';

export default function Stock() {
  const { data, me, t, saveStock, removeStock, toast } = useApp();
  const [q, setQ] = useState('');
  const [f, setF] = useState<Filter>('all');
  const [sort, setSort] = useState<'expiry' | 'name' | 'qty'>('expiry');
  const [edit, setEdit] = useState<StockItem | null>(null);
  const [confirmDel, setConfirmDel] = useState<StockItem | null>(null);
  const [importing, setImporting] = useState(false);
  const med = (id: string) => data.medicines.find((m) => m.id === id)!;

  const rows = useMemo(() => {
    const s = q.trim().toLowerCase();
    return data.stock
      .filter((x) => x.pharmacyId === me)
      .filter((x) => !s || (med(x.medicineId).name + ' ' + med(x.medicineId).generic + ' ' + x.batch).toLowerCase().includes(s))
      .filter((x) => {
        const lvl = expiryLevel(x.expiry);
        if (f === 'low') return available(x) <= x.reorderLevel;
        if (f === 'expiring') return lvl === 'critical' || lvl === 'soon';
        if (f === 'expired') return lvl === 'expired';
        if (f === 'locked') return !isShareable(med(x.medicineId).category);
        return true;
      })
      .sort((a, b) => (sort === 'name' ? med(a.medicineId).name.localeCompare(med(b.medicineId).name) : sort === 'qty' ? available(a) - available(b) : a.expiry.localeCompare(b.expiry)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data.stock, me, q, f, sort]);

  const csv = () =>
    [['Medicine', 'Generic', 'Batch', 'Expiry', 'Qty', 'Reserved', 'Reorder level', 'Avg daily sales'], ...rows.map((x) => [med(x.medicineId).name, med(x.medicineId).generic, x.batch, x.expiry.slice(0, 10), x.qty, x.reserved, x.reorderLevel, x.avgDailySales])]
      .map((r) => r.map(csvCell).join(','))
      .join('\n');

  const download = async () => {
    try {
      await saveTextFile(`my-stock-${new Date().toLocaleDateString('en-CA')}.csv`, csv(), 'text/csv');
    } catch {
      toast(t('errDownload'), 'err');
    }
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(csv());
      toast(t('copied'));
    } catch {
      toast(t('errCopy'), 'err');
    }
  };

  const filters: Filter[] = ['all', 'low', 'expiring', 'expired', 'locked'];

  return (
    <>
      <PageHead
        title={t('navStock')}
        sub={t('stockSub')}
        right={<>
          <Button tone="soft" onClick={() => setImporting(true)}><FileUp size={16} />{t('importCsv')}</Button>
          <Button tone="soft" onClick={copy}><Copy size={16} />{t('copyCsv')}</Button>
          <Button tone="soft" onClick={download}><Download size={16} />CSV</Button>
          <Button onClick={() => setEdit(blank(me!))}><Plus size={17} />{t('addStock')}</Button>
        </>}
      />
      <Card className="p-3 sm:p-4">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-[200px] flex-1">
            <Search size={16} className="absolute start-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('searchStock')} aria-label={t('searchStock')} className={cx(inputCls, 'ps-9')} maxLength={60} />
          </div>
          <select value={sort} onChange={(e) => setSort(e.target.value as typeof sort)} className={cx(inputCls, 'w-auto')} aria-label={t('sortBy')}>
            <option value="expiry">{t('sortExpiry')}</option>
            <option value="name">{t('sortName')}</option>
            <option value="qty">{t('sortQty')}</option>
          </select>
        </div>
        <div className="mt-3 flex flex-wrap gap-2" role="tablist">
          {filters.map((x) => (
            <button key={x} role="tab" aria-selected={f === x} onClick={() => setF(x)} className={cx('h-9 rounded-full px-3.5 text-sm font-semibold', f === x ? 'bg-brand text-cream' : 'bg-brand-50 text-brand hover:bg-brand-100 dark:bg-night-3 dark:text-cream')}>
              {t(('f_' + x) as Key)}
            </button>
          ))}
        </div>
      </Card>

      <Card className="mt-4 overflow-hidden">
        {rows.length === 0 ? (
          <Empty icon={<Boxes />} title={t('emptyStock')} text={t('emptyStockText')} action={<Button tone="soft" onClick={() => { setQ(''); setF('all'); }}>{t('clearFilters')}</Button>} />
        ) : (
          <ul className="divide-y divide-brand-100/70 dark:divide-night-3">
            {rows.map((x) => {
              const m = med(x.medicineId);
              const lvl = expiryLevel(x.expiry);
              const low = available(x) <= x.reorderLevel;
              const sur = surplusUnits(x);
              return (
                <li key={x.id} className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-2 p-4 sm:grid-cols-[minmax(0,2.2fr)_1fr_1fr_1fr_auto]">
                  <div className="min-w-0">
                    <p className="flex flex-wrap items-center gap-2 font-bold">
                      {m.name}
                      {!isShareable(m.category) && <Badge tone="gray"><Lock size={11} />{t(m.category === 'cold-chain' ? 'coldChain' : 'restricted')}</Badge>}
                    </p>
                    <p className="truncate text-sm text-slate-500">{m.generic} · {m.form} · {t('batch')} {x.batch}</p>
                  </div>
                  <div className="text-end sm:text-start">
                    <p className={cx('text-lg font-extrabold tabular-nums', available(x) === 0 ? 'text-red-600' : low && 'text-[#b06a00] dark:text-amber')}>{available(x)}</p>
                    <p className="text-xs text-slate-500">{x.reserved > 0 ? `${x.reserved} ${t('reserved')}` : low ? t('belowReorder') : t('inStock')}</p>
                  </div>
                  <div>
                    <ExpiryBadge iso={x.expiry} />
                    <p className="mt-1 text-xs text-slate-500">{new Date(x.expiry).toLocaleDateString('en-GB', { month: 'short', year: 'numeric' })}</p>
                  </div>
                  <div className="text-sm">
                    {lvl === 'expired' ? <span className="font-semibold text-red-600">{t('removeShelf')}</span> : sur > 0 ? <span className="font-semibold text-[#b06a00] dark:text-amber">{sur} {t('wontSell')}</span> : <span className="text-slate-500">{Math.round(daysLeft(x.expiry))} {t('daysShort')}</span>}
                  </div>
                  <div className="col-span-2 flex gap-1 sm:col-span-1">
                    <Button tone="ghost" size="sm" onClick={() => setEdit(x)} aria-label={`${t('edit')} ${m.name}`}><Pencil size={15} /><span className="sm:hidden">{t('edit')}</span></Button>
                    <Button tone="ghost" size="sm" onClick={() => setConfirmDel(x)} aria-label={`${t('remove')} ${m.name}`} className="text-red-600"><Trash2 size={15} /><span className="sm:hidden">{t('remove')}</span></Button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Card>
      <p className="mt-3 text-xs text-slate-500">{rows.length} {t('lines')}</p>

      {importing && <ImportModal onClose={() => setImporting(false)} />}
      {edit && <StockForm item={edit} onClose={() => setEdit(null)} onSave={(s) => { saveStock(s); setEdit(null); }} />}
      <Modal open={!!confirmDel} onClose={() => setConfirmDel(null)} title={t('confirmRemove')}>
        <p className="text-sm text-slate-600 dark:text-slate-300">{confirmDel && `${med(confirmDel.medicineId).name} · ${t('batch')} ${confirmDel.batch}`}</p>
        <p className="mt-2 text-sm text-slate-500">{t('undoHint')}</p>
        <div className="mt-5 flex justify-end gap-2">
          <Button tone="ghost" onClick={() => setConfirmDel(null)}>{t('cancel')}</Button>
          <Button tone="danger" onClick={() => { if (confirmDel) removeStock(confirmDel.id); setConfirmDel(null); }}>{t('remove')}</Button>
        </div>
      </Modal>
    </>
  );
}

const blank = (pid: string): StockItem => ({
  id: 'n' + Math.random().toString(36).slice(2, 9), pharmacyId: pid, medicineId: 'm2', batch: '', expiry: new Date(Date.now() + 365 * 86_400_000).toISOString(),
  qty: 10, reserved: 0, reorderLevel: 5, avgDailySales: 1,
});

function StockForm({ item, onClose, onSave }: { item: StockItem; onClose: () => void; onSave: (s: StockItem) => void }) {
  const { data, t } = useApp();
  const [s, setS] = useState(item);
  const [err, setErr] = useState('');
  const isNew = !data.stock.some((x) => x.id === item.id);
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const batch = s.batch.trim().toUpperCase();
    if (!/^[A-Z0-9-]{2,16}$/.test(batch)) return setErr(t('errBatch'));
    if (!Number.isInteger(s.qty) || s.qty < s.reserved || s.qty > 100000) return setErr(t('errQtyRange'));
    if (s.reorderLevel < 0 || s.avgDailySales < 0 || s.avgDailySales > 1000) return setErr(t('errNumbers'));
    if (Number.isNaN(new Date(s.expiry).getTime())) return setErr(t('errDate'));
    onSave({ ...s, batch });
  };
  const num = (v: string) => (v === '' ? 0 : Number(v));
  return (
    <Modal open onClose={onClose} title={isNew ? t('addStock') : t('editStock')}>
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Field label={t('medicine')}>
          <select className={inputCls} value={s.medicineId} onChange={(e) => setS({ ...s, medicineId: e.target.value })} disabled={!isNew}>
            {data.medicines.map((m) => <option key={m.id} value={m.id}>{m.name} — {m.generic}</option>)}
          </select>
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label={t('batch')}><input className={inputCls} value={s.batch} maxLength={16} onChange={(e) => setS({ ...s, batch: e.target.value })} placeholder="B2701A" /></Field>
          <Field label={t('expiry')}><input type="date" className={inputCls} value={s.expiry.slice(0, 10)} onChange={(e) => e.target.value && setS({ ...s, expiry: new Date(e.target.value + 'T00:00:00').toISOString() })} /></Field>
          <Field label={t('quantity')}><input type="number" min={0} inputMode="numeric" className={inputCls} value={s.qty} onChange={(e) => setS({ ...s, qty: Math.floor(num(e.target.value)) })} /></Field>
          <Field label={t('reorderLevel')}><input type="number" min={0} inputMode="numeric" className={inputCls} value={s.reorderLevel} onChange={(e) => setS({ ...s, reorderLevel: Math.floor(num(e.target.value)) })} /></Field>
        </div>
        <Field label={t('avgSales')} hint={t('avgSalesHint')}><input type="number" min={0} step="0.1" className={inputCls} value={s.avgDailySales} onChange={(e) => setS({ ...s, avgDailySales: num(e.target.value) })} /></Field>
        {err && <p role="alert" className="text-sm font-semibold text-red-600">{err}</p>}
        <div className="flex justify-end gap-2 pt-1">
          <Button type="button" tone="ghost" onClick={onClose}>{t('cancel')}</Button>
          <Button>{t('save')}</Button>
        </div>
      </form>
    </Modal>
  );
}

function ImportModal({ onClose }: { onClose: () => void }) {
  const { data, me, t, toast, importStock } = useApp();
  const [res, setRes] = useState<CsvResult | null>(null);
  const [name, setName] = useState('');
  const med = (id: string) => data.medicines.find((m) => m.id === id)!;
  const read = async (f?: File) => {
    if (!f) return;
    if (f.size > 1_000_000) return toast(t('errBig'), 'err');
    if (!/\.(csv|txt)$/i.test(f.name)) return toast(t('errCsvType'), 'err');
    setName(f.name);
    setRes(parseStockCsv(await f.text(), data.medicines, me!));
  };
  return (
    <Modal open onClose={onClose} title={t('importCsv')} wide>
      <p className="text-sm text-slate-600 dark:text-slate-300">{t('importHelp')}</p>
      <pre className="mt-3 overflow-x-auto rounded-xl bg-cream p-3 text-xs dark:bg-night" dir="ltr">{CSV_TEMPLATE}</pre>
      <div className="mt-3 flex flex-wrap gap-2">
        <label className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-xl bg-brand px-4 font-semibold text-cream hover:bg-brand-600 focus-within:outline focus-within:outline-2 focus-within:outline-amber">
          <FileUp size={16} />{t('chooseFile')}
          <input type="file" accept=".csv,text/csv,.txt" className="sr-only" onChange={(e) => { read(e.target.files?.[0]); e.target.value = ''; }} />
        </label>
        <Button tone="soft" onClick={async () => { try { await navigator.clipboard.writeText(CSV_TEMPLATE); toast(t('copied')); } catch { toast(t('errCopy'), 'err'); } }}><Copy size={16} />{t('copyTemplate')}</Button>
      </div>
      {res && (
        <div className="mt-5">
          <p className="mb-2 text-sm font-semibold">{name}</p>
          <div className="flex flex-wrap gap-2 text-sm">
            <span className="flex items-center gap-1.5 text-brand dark:text-brand-100"><CheckCircle2 size={16} />{res.rows.length} {t('rowsOk')}</span>
            {res.errors.length > 0 && <span className="flex items-center gap-1.5 text-red-600"><AlertCircle size={16} />{res.errors.length} {t('rowsBad')}</span>}
          </div>
          {res.errors.length > 0 && (
            <ul className="mt-2 max-h-28 overflow-y-auto rounded-xl bg-red-50 p-3 text-xs text-red-700 dark:bg-red-950 dark:text-red-300">
              {res.errors.slice(0, 30).map((e) => <li key={e.line}>{t('line')} {e.line}: {t(('ce_' + e.reason) as Key)}</li>)}
            </ul>
          )}
          {res.rows.length > 0 && (
            <div className="mt-3 max-h-56 overflow-auto rounded-xl border border-brand-100 dark:border-night-3">
              <table className="w-full text-sm">
                <thead className="sticky top-0 bg-brand-50 text-xs dark:bg-night-3"><tr><th className="px-3 py-2 text-start">{t('medicine')}</th><th className="px-3 py-2 text-start">{t('batch')}</th><th className="px-3 py-2 text-start">{t('expiry')}</th><th className="px-3 py-2 text-end">{t('quantity')}</th></tr></thead>
                <tbody className="divide-y divide-brand-100 dark:divide-night-3">
                  {res.rows.slice(0, 100).map((r) => <tr key={r.id}><td className="px-3 py-1.5">{med(r.medicineId).name}</td><td className="px-3 py-1.5 font-mono text-xs">{r.batch}</td><td className="px-3 py-1.5">{r.expiry.slice(0, 10)}</td><td className="px-3 py-1.5 text-end tabular-nums">{r.qty}</td></tr>)}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
      <div className="mt-5 flex justify-end gap-2">
        <Button tone="ghost" onClick={onClose}>{t('cancel')}</Button>
        <Button disabled={!res?.rows.length} onClick={() => { if (res) { importStock(res.rows); onClose(); } }}>{t('importRows')} {res?.rows.length ? `(${res.rows.length})` : ''}</Button>
      </div>
    </Modal>
  );
}
