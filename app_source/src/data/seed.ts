// Demo data. All names, licences and numbers are made up for the demo.
// Dates are built relative to "today" so the demo always looks fresh.
import type { AppData, Medicine, Pharmacy, StockItem, TransferRequest } from '../types';

const DAY = 86_400_000;
export const daysFromNow = (n: number, base = Date.now()) => new Date(base + n * DAY).toISOString();

// Small seeded random generator so the demo is the same every time.
function rng(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

export const pharmacies: Pharmacy[] = [
  { id: 'p1', name: 'Usman Medical Store', nameUr: 'عثمان میڈیکل اسٹور', owner: 'Usman Ali', village: 'Jampur', villageUr: 'جام پور', x: 30, y: 14, licenseNo: 'DL-RJP-0142', joined: daysFromNow(-120), rating: 4.8, active: true },
  { id: 'p2', name: 'Bilal Pharmacy', nameUr: 'بلال فارمیسی', owner: 'Bilal Ahmed', village: 'Fazilpur', villageUr: 'فاضل پور', x: 22, y: 30, licenseNo: 'DL-RJP-0157', joined: daysFromNow(-118), rating: 4.9, active: true },
  { id: 'p3', name: 'Al-Shifa Medicos', nameUr: 'الشفاء میڈیکوز', owner: 'Hina Batool', village: 'Rajanpur', villageUr: 'راجن پور', x: 40, y: 40, licenseNo: 'DL-RJP-0098', joined: daysFromNow(-95), rating: 4.6, active: true },
  { id: 'p4', name: 'Indus Health Pharmacy', nameUr: 'انڈس ہیلتھ فارمیسی', owner: 'Rashid Khan', village: 'Kot Mithan', villageUr: 'کوٹ مٹھن', x: 58, y: 48, licenseNo: 'DL-RJP-0203', joined: daysFromNow(-70), rating: 4.5, active: true },
  { id: 'p5', name: 'Rojhan Care Chemist', nameUr: 'روجھان کیئر کیمسٹ', owner: 'Asif Mazari', village: 'Rojhan', villageUr: 'روجھان', x: 50, y: 68, licenseNo: 'DL-RJP-0219', joined: daysFromNow(-41), rating: 4.4, active: true },
  { id: 'p6', name: 'Dajal Family Pharmacy', nameUr: 'داجل فیملی فارمیسی', owner: 'Sadia Noor', village: 'Dajal', villageUr: 'داجل', x: 12, y: 8, licenseNo: 'DL-RJP-0231', joined: daysFromNow(-20), rating: 4.7, active: true },
];

export const medicines: Medicine[] = [
  { id: 'm1', name: 'Augmentin 625mg', generic: 'Amoxicillin + Clavulanic acid', strength: '625mg', form: 'Tablet ×6', category: 'antibiotic', unitPrice: 520 },
  { id: 'm2', name: 'Panadol 500mg', generic: 'Paracetamol', strength: '500mg', form: 'Strip ×10', category: 'general', unitPrice: 35 },
  { id: 'm3', name: 'Calpol Syrup', generic: 'Paracetamol (paediatric)', strength: '120mg/5ml', form: 'Bottle 60ml', category: 'general', unitPrice: 140 },
  { id: 'm4', name: 'Amoxil 500mg', generic: 'Amoxicillin', strength: '500mg', form: 'Capsule ×10', category: 'antibiotic', unitPrice: 190 },
  { id: 'm5', name: 'Flagyl 400mg', generic: 'Metronidazole', strength: '400mg', form: 'Strip ×10', category: 'antibiotic', unitPrice: 85 },
  { id: 'm6', name: 'Glucophage 500mg', generic: 'Metformin', strength: '500mg', form: 'Strip ×10', category: 'chronic', unitPrice: 75 },
  { id: 'm7', name: 'Tenormin 50mg', generic: 'Atenolol', strength: '50mg', form: 'Strip ×14', category: 'chronic', unitPrice: 160 },
  { id: 'm8', name: 'Ventolin Inhaler', generic: 'Salbutamol', strength: '100mcg', form: 'Inhaler', category: 'chronic', unitPrice: 450 },
  { id: 'm9', name: 'ORS Sachet', generic: 'Oral rehydration salts', strength: '20.5g', form: 'Sachet', category: 'general', unitPrice: 25 },
  { id: 'm10', name: 'Brufen 400mg', generic: 'Ibuprofen', strength: '400mg', form: 'Strip ×10', category: 'general', unitPrice: 60 },
  { id: 'm11', name: 'Septran DS', generic: 'Co-trimoxazole', strength: '960mg', form: 'Strip ×10', category: 'antibiotic', unitPrice: 110 },
  { id: 'm12', name: 'Risek 20mg', generic: 'Omeprazole', strength: '20mg', form: 'Capsule ×14', category: 'general', unitPrice: 290 },
  { id: 'm13', name: 'Zyrtec 10mg', generic: 'Cetirizine', strength: '10mg', form: 'Strip ×10', category: 'general', unitPrice: 180 },
  { id: 'm14', name: 'Gravinate 50mg', generic: 'Dimenhydrinate', strength: '50mg', form: 'Strip ×10', category: 'general', unitPrice: 45 },
  { id: 'm15', name: 'Ascard 75mg', generic: 'Aspirin (low dose)', strength: '75mg', form: 'Strip ×30', category: 'chronic', unitPrice: 70 },
  { id: 'm16', name: 'Insulin Mixtard 30', generic: 'Human insulin', strength: '100IU/ml', form: 'Vial 10ml', category: 'cold-chain', unitPrice: 1350 },
  { id: 'm17', name: 'Xanax 0.5mg', generic: 'Alprazolam', strength: '0.5mg', form: 'Strip ×10', category: 'restricted', unitPrice: 120 },
  { id: 'm18', name: 'Tramal 50mg', generic: 'Tramadol', strength: '50mg', form: 'Capsule ×10', category: 'restricted', unitPrice: 150 },
];

function buildStock(): StockItem[] {
  const r = rng(42);
  const items: StockItem[] = [];
  let n = 1;
  for (const p of pharmacies) {
    for (const m of medicines) {
      if (r() < 0.22) continue; // not every store keeps every item
      const expiryDays = Math.round(20 + r() * 600);
      const avg = Math.max(0.2, Math.round((m.category === 'general' ? 3 : 1.2) * (0.4 + r() * 1.4) * 10) / 10);
      items.push({
        id: `s${n++}`,
        pharmacyId: p.id,
        medicineId: m.id,
        batch: `B${(2400 + Math.floor(r() * 600)).toString()}${String.fromCharCode(65 + Math.floor(r() * 6))}`,
        expiry: daysFromNow(expiryDays),
        qty: Math.round(4 + r() * 60),
        reserved: 0,
        reorderLevel: Math.max(3, Math.round(avg * 7)),
        avgDailySales: avg,
      });
    }
  }
  // The story from the pitch video: Usman is OUT of Augmentin, Bilal has it expiring soon.
  const set = (pid: string, mid: string, patch: Partial<StockItem>) => {
    const it = items.find((i) => i.pharmacyId === pid && i.medicineId === mid);
    if (it) Object.assign(it, patch);
    else items.push({ id: `s${n++}`, pharmacyId: pid, medicineId: mid, batch: 'B2611A', expiry: daysFromNow(300), qty: 10, reserved: 0, reorderLevel: 6, avgDailySales: 1, ...patch });
  };
  set('p1', 'm1', { qty: 0, reorderLevel: 6, avgDailySales: 1.1, expiry: daysFromNow(240) });
  set('p2', 'm1', { qty: 38, avgDailySales: 0.3, expiry: daysFromNow(75), batch: 'B2703C' });
  set('p3', 'm1', { qty: 9, avgDailySales: 0.8, expiry: daysFromNow(410) });
  set('p1', 'm3', { qty: 2, reorderLevel: 8, avgDailySales: 1.6 });
  set('p4', 'm3', { qty: 44, avgDailySales: 0.5, expiry: daysFromNow(58) });
  set('p1', 'm8', { qty: 1, reorderLevel: 3, avgDailySales: 0.4 });
  set('p1', 'm9', { qty: 120, avgDailySales: 1.0, expiry: daysFromNow(45) });
  set('p1', 'm16', { qty: 6, avgDailySales: 0.2, expiry: daysFromNow(90) });
  set('p1', 'm17', { qty: 12, avgDailySales: 0.3 });
  set('p1', 'm5', { qty: 18, avgDailySales: 0.9, expiry: daysFromNow(-3) });
  return items;
}

function buildHistory(): TransferRequest[] {
  const r = rng(7);
  const list: TransferRequest[] = [];
  const shareable = medicines.filter((m) => m.category !== 'restricted' && m.category !== 'cold-chain');
  for (let i = 0; i < 26; i++) {
    const req = pharmacies[Math.floor(r() * pharmacies.length)];
    let sup = pharmacies[Math.floor(r() * pharmacies.length)];
    if (sup.id === req.id) sup = pharmacies[(pharmacies.indexOf(req) + 1) % pharmacies.length];
    const med = shareable[Math.floor(r() * shareable.length)];
    const created = Date.now() - Math.round((2 + r() * 54) * DAY);
    const declined = r() < 0.1;
    const responseMin = Math.round(4 + r() * 50);
    const at = (min: number) => new Date(created + min * 60_000).toISOString();
    const qty = Math.round(2 + r() * 14);
    list.push({
      id: `h${i}`,
      code: `TR-${1001 + i}`,
      requesterId: req.id,
      supplierId: sup.id,
      medicineId: med.id,
      stockId: '',
      qty,
      urgency: r() < 0.3 ? 'urgent' : 'normal',
      status: declined ? 'declined' : 'completed',
      pickupCode: String(1000 + Math.floor(r() * 9000)),
      assistantName: 'Pharmacy assistant',
      unitPrice: med.unitPrice,
      createdAt: at(0),
      updatedAt: at(declined ? responseMin : responseMin + 90),
      history: declined
        ? [{ status: 'pending', at: at(0), by: req.id }, { status: 'declined', at: at(responseMin), by: sup.id, note: 'Stock needed locally' }]
        : [
            { status: 'pending', at: at(0), by: req.id },
            { status: 'accepted', at: at(responseMin), by: sup.id },
            { status: 'ready', at: at(responseMin + 20), by: sup.id },
            { status: 'completed', at: at(responseMin + 90), by: sup.id, note: 'Collected by pharmacy assistant' },
          ],
      invoiceNo: declined ? undefined : `INV-${5001 + i}`,
    });
  }
  return list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function createSeed(): AppData {
  const stock = buildStock();
  const requests = buildHistory();
  // Two live requests so the demo opens "mid-use".
  const now = Date.now();
  const bilalAug = stock.find((s) => s.pharmacyId === 'p2' && s.medicineId === 'm1')!;
  const usmanPan = stock.find((s) => s.pharmacyId === 'p1' && s.medicineId === 'm2');
  if (usmanPan) {
    usmanPan.qty = Math.max(usmanPan.qty, 30);
    requests.unshift({
      id: 'live1', code: 'TR-1030', requesterId: 'p6', supplierId: 'p1', medicineId: 'm2', stockId: usmanPan.id, qty: 10,
      urgency: 'urgent', status: 'pending', pickupCode: '4821', assistantName: 'Kamran', unitPrice: 35,
      createdAt: new Date(now - 14 * 60_000).toISOString(), updatedAt: new Date(now - 14 * 60_000).toISOString(),
      history: [{ status: 'pending', at: new Date(now - 14 * 60_000).toISOString(), by: 'p6' }],
      note: 'Fever cases in the village — need today',
    });
  }
  return {
    version: 1,
    pharmacies,
    medicines,
    stock,
    requests,
    notifications: [
      { id: 'n1', pharmacyId: 'p1', text: 'Dajal Family Pharmacy requests 10 × Panadol 500mg (urgent)', textUr: 'داجل فیملی فارمیسی کو پیناڈول کی 10 اسٹرپس فوری چاہییں', at: new Date(now - 14 * 60_000).toISOString(), read: false, page: 'requests' },
      { id: 'n2', pharmacyId: 'p1', text: `Augmentin 625mg is out of stock. ${bilalAug.qty} available 18 km away.`, textUr: 'آگمنٹن ختم ہے۔ 18 کلومیٹر دور دستیاب ہے۔', at: new Date(now - 60 * 60_000).toISOString(), read: false, page: 'search' },
    ],
    audit: [{ id: 'a0', at: new Date(now - 2 * DAY).toISOString(), pharmacyId: 'p1', action: 'Joined the network pilot' }],
    settings: { lang: 'en', theme: 'system', autoLockMinutes: 10 },
    seq: 1031,
  };
}
