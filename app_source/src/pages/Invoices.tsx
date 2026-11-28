// Invoices: one for every completed transfer (pilot rule). View, copy or print.
import { useState } from 'react';
import { Copy, FileText, Printer } from 'lucide-react';
import { useApp } from '../store';
import { Button, Card, Empty, Logo, Modal, PageHead } from '../components/ui';
import { formatPKR, inFrame } from '../lib/logic';
import { QR } from '../components/extras';
import type { TransferRequest } from '../types';

export default function Invoices() {
  const { data, me, t, ur } = useApp();
  const [open, setOpen] = useState<TransferRequest | null>(null);
  const list = data.requests.filter((r) => r.status === 'completed' && r.invoiceNo && (r.requesterId === me || r.supplierId === me));
  const name = (id: string) => { const p = data.pharmacies.find((x) => x.id === id)!; return ur ? p.nameUr : p.name; };
  const med = (id: string) => data.medicines.find((m) => m.id === id)!;
  const sales = list.filter((r) => r.supplierId === me).reduce((a, r) => a + r.qty * r.unitPrice, 0);
  const buys = list.filter((r) => r.requesterId === me).reduce((a, r) => a + r.qty * r.unitPrice, 0);

  return (
    <>
      <PageHead title={t('navInvoices')} sub={t('invoicesSub')} />
      <div className="mb-4 grid grid-cols-2 gap-3">
        <Card className="p-4"><p className="text-sm text-slate-500">{t('suppliedOut')}</p><p className="text-2xl font-extrabold tabular-nums">{formatPKR(sales)}</p></Card>
        <Card className="p-4"><p className="text-sm text-slate-500">{t('receivedIn')}</p><p className="text-2xl font-extrabold tabular-nums">{formatPKR(buys)}</p></Card>
      </div>
      <Card className="overflow-hidden">
        {list.length === 0 ? <Empty icon={<FileText />} title={t('noInvoices')} text={t('noInvoicesText')} /> : (
          <div className="scroll overflow-x-auto">
            <table className="w-full min-w-[640px] text-sm">
              <thead className="bg-brand-50 text-start text-xs uppercase text-brand dark:bg-night-3 dark:text-cream">
                <tr>{[t('invoice'), t('date'), t('medicine'), t('fromTo'), t('amount'), ''].map((h, i) => <th key={i} className="px-4 py-3 text-start font-bold">{h}</th>)}</tr>
              </thead>
              <tbody className="divide-y divide-brand-100/70 dark:divide-night-3">
                {list.map((r) => (
                  <tr key={r.id}>
                    <td className="px-4 py-3 font-mono text-xs">{r.invoiceNo}</td>
                    <td className="px-4 py-3 whitespace-nowrap">{new Date(r.updatedAt).toLocaleDateString('en-GB')}</td>
                    <td className="px-4 py-3">{r.qty} × {med(r.medicineId).name}</td>
                    <td className="px-4 py-3">{r.supplierId === me ? `→ ${name(r.requesterId)}` : `← ${name(r.supplierId)}`}</td>
                    <td className="px-4 py-3 text-end font-semibold tabular-nums whitespace-nowrap">{formatPKR(r.qty * r.unitPrice)}</td>
                    <td className="px-4 py-3 text-end"><Button tone="ghost" size="sm" onClick={() => setOpen(r)}>{t('view')}</Button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
      {open && <InvoiceView r={open} onClose={() => setOpen(null)} />}
    </>
  );
}

function InvoiceView({ r, onClose }: { r: TransferRequest; onClose: () => void }) {
  const { data, t, toast } = useApp();
  const sup = data.pharmacies.find((p) => p.id === r.supplierId)!;
  const req = data.pharmacies.find((p) => p.id === r.requesterId)!;
  const m = data.medicines.find((x) => x.id === r.medicineId)!;
  const total = r.qty * r.unitPrice;
  const text = [
    `TRANSFER INVOICE ${r.invoiceNo}`, `Date: ${new Date(r.updatedAt).toLocaleString('en-GB')}`, `Ref: ${r.code}`,
    `From: ${sup.name}, ${sup.village} (Licence ${sup.licenseNo})`, `To: ${req.name}, ${req.village} (Licence ${req.licenseNo})`,
    `Item: ${m.name} (${m.generic}) ${m.form}`, `Qty: ${r.qty} × Rs ${r.unitPrice} = ${formatPKR(total)}`,
    `Collected by: ${r.assistantName} (pickup code verified)`, 'Rural Pharmacy Stock Sharing Network — no patient data recorded.',
  ].join('\n');
  return (
    <Modal open onClose={onClose} title={`${t('invoice')} ${r.invoiceNo}`} wide>
      <div id="invoice" className="rounded-2xl border border-brand-100 p-5 dark:border-night-3">
        <div className="flex items-center justify-between gap-3 border-b border-brand-100 pb-4 dark:border-night-3">
          <div className="flex items-center gap-3"><Logo size={40} /><div><p className="font-extrabold">{t('appShort')}</p><p className="text-xs text-slate-500">{t('transferInvoice')}</p></div></div>
          <div className="text-end text-sm"><p className="font-mono font-bold">{r.invoiceNo}</p><p className="text-slate-500">{new Date(r.updatedAt).toLocaleDateString('en-GB')}</p></div>
        </div>
        <div className="grid gap-4 py-4 text-sm sm:grid-cols-2">
          <div><p className="text-xs font-bold uppercase text-slate-500">{t('supplier')}</p><p className="font-bold">{sup.name}</p><p>{sup.village} · {sup.licenseNo}</p></div>
          <div><p className="text-xs font-bold uppercase text-slate-500">{t('receiver')}</p><p className="font-bold">{req.name}</p><p>{req.village} · {req.licenseNo}</p></div>
        </div>
        <table className="w-full text-sm">
          <thead><tr className="border-y border-brand-100 dark:border-night-3"><th className="py-2 text-start">{t('medicine')}</th><th className="py-2 text-end">{t('quantity')}</th><th className="py-2 text-end">{t('price')}</th><th className="py-2 text-end">{t('amount')}</th></tr></thead>
          <tbody><tr><td className="py-2">{m.name}<br /><span className="text-xs text-slate-500">{m.generic} · {m.form}</span></td><td className="py-2 text-end tabular-nums">{r.qty}</td><td className="py-2 text-end tabular-nums">{r.unitPrice}</td><td className="py-2 text-end font-bold tabular-nums">{formatPKR(total)}</td></tr></tbody>
        </table>
        <div className="mt-4 flex items-end justify-between gap-4">
          <p className="text-xs text-slate-500">{t('ref')} {r.code} · {t('collectedBy')} {r.assistantName} · {t('codeVerified')}</p>
          <div className="shrink-0 text-center"><QR text={`RPN-INV|${r.invoiceNo}|${r.code}|${sup.licenseNo}>${req.licenseNo}|${m.name}|${r.qty}|${total}`} size={88} label={`${t('invoice')} QR`} /><p className="mt-1 text-[10px] text-slate-500">{t('scanVerify')}</p></div>
        </div>
      </div>
      <div className="mt-4 flex flex-wrap justify-end gap-2">
        <Button tone="soft" onClick={async () => { try { await navigator.clipboard.writeText(text); toast(t('copied')); } catch { toast(t('errCopy'), 'err'); } }}><Copy size={16} />{t('copy')}</Button>
        {!inFrame && <Button onClick={() => { try { window.print(); } catch { toast(t('errPrint'), 'err'); } }}><Printer size={16} />{t('print')}</Button>}
      </div>
    </Modal>
  );
}
