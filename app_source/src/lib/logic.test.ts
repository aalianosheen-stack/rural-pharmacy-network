import { createSeed, daysFromNow } from '../data/seed';
import { csvCell, expiryLevel, findMatches, forecast, kpis, nextActions, reorderTips, surplusUnits, validateBackup } from './logic';
import type { StockItem, TransferRequest } from '../types';

const stock = (p: Partial<StockItem>): StockItem => ({ id: 'x', pharmacyId: 'p1', medicineId: 'm2', batch: 'B1', expiry: daysFromNow(100), qty: 50, reserved: 0, reorderLevel: 5, avgDailySales: 1, ...p });

describe('expiry', () => {
  it('classifies levels', () => {
    expect(expiryLevel(daysFromNow(-1))).toBe('expired');
    expect(expiryLevel(daysFromNow(10))).toBe('critical');
    expect(expiryLevel(daysFromNow(60))).toBe('soon');
    expect(expiryLevel(daysFromNow(200))).toBe('ok');
  });
  it('computes surplus that will not sell before expiry', () => {
    expect(surplusUnits(stock({ qty: 50, avgDailySales: 0.2, expiry: daysFromNow(100) }))).toBe(30);
    expect(surplusUnits(stock({ qty: 50, avgDailySales: 1, expiry: daysFromNow(100) }))).toBe(0);
    expect(surplusUnits(stock({ expiry: daysFromNow(-5) }))).toBe(0);
    expect(surplusUnits(stock({ qty: 50, reserved: 40, avgDailySales: 0, expiry: daysFromNow(30) }))).toBe(10);
  });
});

describe('matching', () => {
  const d = createSeed();
  it('finds Augmentin for Usman and never returns his own store', () => {
    const m = findMatches(d, 'p1', 'm1', 10);
    expect(m.length).toBeGreaterThan(0);
    expect(m.every((x) => x.pharmacy.id !== 'p1')).toBe(true);
    expect(m[0].pharmacy.id).toBe('p2'); // Bilal: near, enough, short-dated
    expect(m[0].reasons).toContain('saves-expiry');
  });
  it('sorts by score', () => {
    const m = findMatches(d, 'p1', 'm2', 5);
    for (let i = 1; i < m.length; i++) expect(m[i - 1].score).toBeGreaterThanOrEqual(m[i].score);
  });
  it('suggests borrowing from the network', () => {
    const tips = reorderTips(d, 'p1');
    const aug = tips.find((x) => x.medicine.id === 'm1');
    expect(aug?.networkMatch?.pharmacy.id).toBe('p2');
    expect(aug!.saving).toBeGreaterThan(0);
  });
});

describe('workflow rules', () => {
  const r = { requesterId: 'p1', supplierId: 'p2', status: 'pending' } as TransferRequest;
  it('only the supplier accepts, only the requester cancels', () => {
    expect(nextActions(r, 'p2')).toEqual(['accepted', 'declined']);
    expect(nextActions(r, 'p1')).toEqual(['cancelled']);
    expect(nextActions(r, 'p3')).toEqual([]);
    expect(nextActions({ ...r, status: 'ready' }, 'p1')).toEqual([]);
    expect(nextActions({ ...r, status: 'completed' }, 'p2')).toEqual([]);
  });
});

describe('maths and safety', () => {
  it('forecast follows a trend', () => {
    const f = forecast([1, 2, 3, 4], 2);
    expect(f.slope).toBeCloseTo(1);
    expect(f.next).toEqual([5, 6]);
    expect(forecast([], 2).next).toEqual([0, 0]);
  });
  it('kpis are sane', () => {
    const k = kpis(createSeed(), null);
    expect(k.fillRate).toBeGreaterThan(0);
    expect(k.fillRate).toBeLessThanOrEqual(100);
  });
  it('blocks spreadsheet formula injection', () => {
    expect(csvCell('=HYPERLINK("x")')).toBe(`"'=HYPERLINK(""x"")"`);
    expect(csvCell('a,b')).toBe('"a,b"');
  });
  it('rejects bad backups', () => {
    expect(validateBackup(null)).not.toBeNull();
    expect(validateBackup({ version: 2 })).not.toBeNull();
    expect(validateBackup({ ...createSeed(), stock: [{ qty: -1 }] })).not.toBeNull();
    expect(validateBackup(createSeed())).toBeNull();
  });
});

describe('csv import', () => {
  const meds = createSeed().medicines;
  it('reads the template and different date styles', async () => {
    const { CSV_TEMPLATE, parseStockCsv } = await import('./logic');
    const r = parseStockCsv(CSV_TEMPLATE, meds, 'p1');
    expect(r.errors).toEqual([]);
    expect(r.rows.length).toBe(2);
    expect(r.rows[1].expiry.slice(0, 10)).toBe('2027-09-30');
  });
  it('flags bad rows with reasons and handles quotes', async () => {
    const { parseStockCsv } = await import('./logic');
    const csv = 'Medicine,Batch,Expiry,Qty\n"Panadol 500mg",B1,12/2027,5\nUnknown pill,B2,2027-01-01,5\nPanadol 500mg,!!,2027-01-01,5\nPanadol 500mg,B3,soon,5\nPanadol 500mg,B4,2027-01-01,-2';
    const r = parseStockCsv(csv, meds, 'p1');
    expect(r.rows.length).toBe(1);
    expect(r.rows[0].expiry.slice(0, 10)).toBe('2027-12-31');
    expect(r.errors.map((e) => e.reason)).toEqual(['medicine', 'batch', 'date', 'qty']);
    expect(parseStockCsv('a,b\n1,2', meds, 'p1').errors[0].reason).toBe('columns');
  });
});
