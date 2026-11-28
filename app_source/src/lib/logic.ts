// Pure business logic (no screen code) — easy to test and reuse.
import type { AppData, Category, Medicine, Pharmacy, RequestStatus, StockItem, TransferRequest } from '../types';

const DAY = 86_400_000;

export const isShareable = (c: Category) => c !== 'restricted' && c !== 'cold-chain';

export const distanceKm = (a: Pharmacy, b: Pharmacy) => Math.round(Math.hypot(a.x - b.x, a.y - b.y));

export const daysLeft = (iso: string, now = Date.now()) => Math.ceil((new Date(iso).getTime() - now) / DAY);

export type ExpiryLevel = 'expired' | 'critical' | 'soon' | 'ok';
export function expiryLevel(iso: string, now = Date.now()): ExpiryLevel {
  const d = daysLeft(iso, now);
  if (d <= 0) return 'expired';
  if (d <= 30) return 'critical';
  if (d <= 90) return 'soon';
  return 'ok';
}

export const available = (s: StockItem) => Math.max(0, s.qty - s.reserved);

/** Units that will probably NOT sell before expiry (the money at risk). */
export function surplusUnits(s: StockItem, now = Date.now()) {
  const d = daysLeft(s.expiry, now);
  if (d <= 0) return 0;
  const willSell = s.avgDailySales * d;
  return Math.max(0, Math.floor(available(s) - willSell));
}

export const daysOfCover = (s: StockItem) => (s.avgDailySales > 0 ? available(s) / s.avgDailySales : Infinity);

export interface Match {
  stock: StockItem;
  pharmacy: Pharmacy;
  km: number;
  score: number; // 0–100
  reasons: string[];
}

/**
 * Rank other members' stock for a medicine.
 * Closer = better, enough quantity = better, and sooner (but safe) expiry = better,
 * because sharing short-dated stock saves it from being thrown away (FEFO).
 */
export function findMatches(data: AppData, me: string, medicineId: string, qtyNeeded: number, now = Date.now()): Match[] {
  const mine = data.pharmacies.find((p) => p.id === me);
  if (!mine) return [];
  return data.stock
    .filter((s) => s.medicineId === medicineId && s.pharmacyId !== me && available(s) > 0 && daysLeft(s.expiry, now) > 14)
    .map((s) => {
      const pharmacy = data.pharmacies.find((p) => p.id === s.pharmacyId)!;
      const km = distanceKm(mine, pharmacy);
      const d = daysLeft(s.expiry, now);
      const distScore = Math.max(0, 1 - km / 70);
      const qtyScore = Math.min(1, available(s) / Math.max(1, qtyNeeded));
      const fefoScore = d < 180 ? 1 : d < 365 ? 0.6 : 0.3;
      const trust = (pharmacy.rating - 3) / 2;
      const score = Math.round(100 * (0.4 * distScore + 0.25 * qtyScore + 0.2 * fefoScore + 0.15 * trust));
      const reasons: string[] = [];
      if (km <= 20) reasons.push('near');
      if (qtyScore >= 1) reasons.push('enough');
      if (surplusUnits(s, now) > 0) reasons.push('saves-expiry');
      if (pharmacy.rating >= 4.7) reasons.push('trusted');
      return { stock: s, pharmacy, km, score, reasons };
    })
    .filter((m) => m.pharmacy.active)
    .sort((a, b) => b.score - a.score);
}

/** Allowed next steps for a request, and who may take them. */
export function nextActions(r: TransferRequest, me: string): RequestStatus[] {
  const supplier = r.supplierId === me;
  const requester = r.requesterId === me;
  switch (r.status) {
    case 'pending':
      return supplier ? ['accepted', 'declined'] : requester ? ['cancelled'] : [];
    case 'accepted':
      return supplier ? ['ready'] : requester ? ['cancelled'] : [];
    case 'ready':
      return supplier ? ['completed'] : [];
    default:
      return [];
  }
}

/** Simple linear trend over weekly numbers, then project forward. */
export function forecast(series: number[], ahead: number) {
  const n = series.length;
  if (n === 0) return { slope: 0, next: Array(ahead).fill(0) as number[] };
  const xs = series.map((_, i) => i);
  const mx = xs.reduce((a, b) => a + b, 0) / n;
  const my = series.reduce((a, b) => a + b, 0) / n;
  let num = 0;
  let den = 0;
  xs.forEach((x, i) => {
    num += (x - mx) * (series[i] - my);
    den += (x - mx) ** 2;
  });
  const slope = den === 0 ? 0 : num / den;
  const icpt = my - slope * mx;
  const next = Array.from({ length: ahead }, (_, k) => Math.max(0, Math.round((icpt + slope * (n + k)) * 10) / 10));
  return { slope, next };
}

/** Weekly unit demand history for one stock line (synthetic but stable, derived from avg sales). */
export function weeklyDemand(s: StockItem, weeks = 8): number[] {
  let seed = [...s.id].reduce((a, c) => a + c.charCodeAt(0), 0);
  const out: number[] = [];
  for (let w = 0; w < weeks; w++) {
    seed = (seed * 9301 + 49297) % 233280;
    const noise = 0.75 + (seed / 233280) * 0.5;
    const trend = 0.85 + (w / weeks) * 0.3;
    out.push(Math.round(s.avgDailySales * 7 * noise * trend));
  }
  return out;
}

export interface ReorderTip {
  stock: StockItem;
  medicine: Medicine;
  cover: number;
  suggestQty: number;
  networkMatch?: Match;
  saving: number; // PKR kept in the network instead of a new purchase
}

export function reorderTips(data: AppData, me: string, now = Date.now()): ReorderTip[] {
  return data.stock
    .filter((s) => s.pharmacyId === me && available(s) <= s.reorderLevel && daysLeft(s.expiry, now) > 0)
    .map((s) => {
      const medicine = data.medicines.find((m) => m.id === s.medicineId)!;
      const suggestQty = Math.max(1, Math.ceil(s.avgDailySales * 30 - available(s)));
      const networkMatch = isShareable(medicine.category)
        ? findMatches(data, me, s.medicineId, suggestQty, now).find((m) => surplusUnits(m.stock, now) > 0)
        : undefined;
      const takeQty = networkMatch ? Math.min(suggestQty, surplusUnits(networkMatch.stock, now)) : 0;
      return { stock: s, medicine, cover: daysOfCover(s), suggestQty, networkMatch, saving: takeQty * medicine.unitPrice };
    })
    .sort((a, b) => a.cover - b.cover);
}

export interface Kpis {
  completed: number;
  fillRate: number;
  avgResponseMin: number;
  pkrMoved: number;
  atRiskPkr: number;
  outOfStock: number;
}

export function kpis(data: AppData, me: string | null, now = Date.now()): Kpis {
  const reqs = data.requests.filter((r) => !me || r.requesterId === me || r.supplierId === me);
  const done = reqs.filter((r) => r.status === 'completed');
  const decided = reqs.filter((r) => r.status === 'completed' || r.status === 'declined');
  const responses = reqs
    .map((r) => {
      const a = r.history.find((h) => h.status === 'accepted' || h.status === 'declined');
      return a ? (new Date(a.at).getTime() - new Date(r.createdAt).getTime()) / 60_000 : null;
    })
    .filter((x): x is number => x !== null);
  const myStock = data.stock.filter((s) => !me || s.pharmacyId === me);
  const price = (id: string) => data.medicines.find((m) => m.id === id)?.unitPrice ?? 0;
  return {
    completed: done.length,
    fillRate: decided.length ? Math.round((done.length / decided.length) * 100) : 0,
    avgResponseMin: responses.length ? Math.round(responses.reduce((a, b) => a + b, 0) / responses.length) : 0,
    pkrMoved: done.reduce((a, r) => a + r.qty * r.unitPrice, 0),
    atRiskPkr: myStock.reduce((a, s) => a + surplusUnits(s, now) * price(s.medicineId), 0),
    outOfStock: myStock.filter((s) => available(s) === 0).length,
  };
}

/** Completed transfers per week for the last n weeks (oldest first). */
export function weeklyTransfers(data: AppData, weeks = 8, now = Date.now()) {
  const out = Array(weeks).fill(0) as number[];
  for (const r of data.requests) {
    if (r.status !== 'completed') continue;
    const w = Math.floor((now - new Date(r.updatedAt).getTime()) / (7 * DAY));
    if (w >= 0 && w < weeks) out[weeks - 1 - w]++;
  }
  return out;
}

export const formatPKR = (n: number) => 'Rs ' + Math.round(n).toLocaleString('en-PK');

/** Escape text for CSV cells and stop spreadsheet formula injection. */
export function csvCell(v: unknown) {
  let s = String(v ?? '');
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/** Validate an imported backup before trusting it. Returns an error message or null. */
export function validateBackup(x: unknown): string | null {
  if (!x || typeof x !== 'object') return 'Not a backup file';
  const d = x as Partial<AppData>;
  if (d.version !== 1) return 'Unknown backup version';
  for (const k of ['pharmacies', 'medicines', 'stock', 'requests', 'notifications', 'audit'] as const) {
    if (!Array.isArray(d[k])) return `Missing list: ${k}`;
  }
  if (d.stock!.some((s) => typeof s?.qty !== 'number' || s.qty < 0 || typeof s.expiry !== 'string' || typeof s.id !== 'string'))
    return 'Stock rows are damaged';
  if (d.pharmacies!.some((p) => typeof p?.id !== 'string' || typeof p.name !== 'string')) return 'Pharmacy rows are damaged';
  if (typeof d.seq !== 'number' || !d.settings) return 'Settings are missing';
  return null;
}

/** Split CSV text into rows of cells (handles quotes and commas inside quotes). */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let q = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) {
      if (ch === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (ch === '"') q = false;
      else cell += ch;
    } else if (ch === '"') q = true;
    else if (ch === ',') { row.push(cell); cell = ''; }
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      row.push(cell); rows.push(row); row = []; cell = '';
    } else cell += ch;
  }
  if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
  return rows.filter((r) => r.some((c) => c.trim() !== ''));
}

export const CSV_TEMPLATE = 'Medicine,Batch,Expiry,Qty,Reorder level,Avg daily sales\nPanadol 500mg,B2701A,2027-06-30,40,10,3\nAugmentin 625mg,B2702C,30/09/2027,12,6,1';

function parseDate(s: string): string | null {
  const t = s.trim();
  let m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(t);
  if (m) return new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])).toISOString();
  m = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/.exec(t);
  if (m) return new Date(Date.UTC(+m[3], +m[2] - 1, +m[1])).toISOString();
  m = /^(\d{1,2})[/.-](\d{4})$/.exec(t); // MM/YYYY like on cartons → last day of month
  if (m) return new Date(Date.UTC(+m[2], +m[1], 0)).toISOString();
  return null;
}

export interface CsvResult {
  rows: StockItem[];
  errors: { line: number; reason: string }[];
}

/** Read a stock CSV (max 500 lines) and check every row before anything is saved. */
export function parseStockCsv(text: string, medicines: Medicine[], pharmacyId: string): CsvResult {
  const all = parseCsv(text).slice(0, 501);
  const out: CsvResult = { rows: [], errors: [] };
  if (!all.length) return { rows: [], errors: [{ line: 1, reason: 'empty' }] };
  const head = all[0].map((h) => h.trim().toLowerCase());
  const col = (...names: string[]) => head.findIndex((h) => names.some((n) => h.includes(n)));
  const ci = { med: col('medicine', 'name', 'item'), batch: col('batch'), exp: col('expiry', 'exp'), qty: col('qty', 'quantity'), re: col('reorder'), avg: col('avg', 'daily', 'sales') };
  if (ci.med < 0 || ci.batch < 0 || ci.exp < 0 || ci.qty < 0) return { rows: [], errors: [{ line: 1, reason: 'columns' }] };
  all.slice(1).forEach((r, k) => {
    const line = k + 2;
    const name = (r[ci.med] ?? '').trim().toLowerCase();
    const med = medicines.find((m) => m.name.toLowerCase() === name) ?? medicines.find((m) => name && (m.name.toLowerCase().startsWith(name) || m.generic.toLowerCase() === name));
    if (!med) return out.errors.push({ line, reason: 'medicine' });
    const batch = (r[ci.batch] ?? '').trim().toUpperCase();
    if (!/^[A-Z0-9-]{2,16}$/.test(batch)) return out.errors.push({ line, reason: 'batch' });
    const expiry = parseDate(r[ci.exp] ?? '');
    if (!expiry) return out.errors.push({ line, reason: 'date' });
    const qty = Number((r[ci.qty] ?? '').trim());
    if (!Number.isInteger(qty) || qty < 0 || qty > 100000) return out.errors.push({ line, reason: 'qty' });
    const re = ci.re >= 0 && r[ci.re]?.trim() ? Number(r[ci.re]) : 5;
    const avg = ci.avg >= 0 && r[ci.avg]?.trim() ? Number(r[ci.avg]) : 1;
    if (!Number.isFinite(re) || re < 0 || !Number.isFinite(avg) || avg < 0 || avg > 1000) return out.errors.push({ line, reason: 'numbers' });
    out.rows.push({ id: 'c' + Math.random().toString(36).slice(2, 10), pharmacyId, medicineId: med.id, batch, expiry, qty, reserved: 0, reorderLevel: Math.floor(re), avgDailySales: avg });
  });
  return out;
}

/**
 * Save a text file. Inside the claude.ai viewer it uses the viewer's safe download;
 * when the file is opened on a PC it uses a normal browser download.
 */
export async function saveTextFile(filename: string, text: string, type: string): Promise<boolean> {
  const w = window as unknown as { claude?: { use: (n: string) => Promise<{ save: (o: { filename: string; data: string }) => Promise<unknown> } | null> } };
  if (w.claude?.use) {
    const dl = await w.claude.use('downloads').catch(() => null);
    if (dl) {
      await dl.save({ filename, data: text });
      return true;
    }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  return true;
}

/** True when the app runs inside another page (e.g. the claude.ai viewer), where print and microphone are blocked. */
export const inFrame = (() => {
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
})();
