// App "brain": holds all data, saves it in this browser, and offers safe actions to screens.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { createSeed } from './data/seed';
import { available, daysLeft, isShareable, nextActions, validateBackup } from './lib/logic';
import type { AppData, Page, RequestStatus, Settings, StockItem } from './types';
import { tr, type Key } from './i18n';

const KEY = 'rpn-data-v1';
const SESSION = 'rpn-session';

function load(): AppData {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (!validateBackup(parsed)) return parsed as AppData;
    }
  } catch {
    /* storage blocked or damaged — start from demo data */
  }
  return createSeed();
}

const uid = () => Math.random().toString(36).slice(2, 10);
const pin4 = () => {
  const a = new Uint32Array(1);
  crypto.getRandomValues(a);
  return String(1000 + (a[0] % 9000));
};

export interface Toast {
  id: string;
  text: string;
  tone: 'ok' | 'warn' | 'err';
  undo?: AppData;
}

interface Ctx {
  data: AppData;
  me: string | null;
  page: Page;
  go: (p: Page, focus?: string) => void;
  focus: string | null;
  t: (k: Key) => string;
  ur: boolean;
  login: (pid: string, pin: string) => boolean;
  logout: () => void;
  saveStock: (s: StockItem) => void;
  removeStock: (id: string) => void;
  createRequest: (o: { stockId: string; qty: number; urgency: 'normal' | 'urgent'; note: string; assistantName: string }) => string | null;
  advance: (id: string, to: RequestStatus, opts?: { note?: string; code?: string }) => string | null;
  readAll: () => void;
  readOne: (id: string) => void;
  setSettings: (s: Partial<Settings>) => void;
  setActive: (pid: string, active: boolean) => void;
  importData: (x: unknown) => string | null;
  reset: () => void;
  toasts: Toast[];
  toast: (text: string, tone?: Toast['tone'], undo?: AppData) => void;
  dismiss: (id: string) => void;
  undo: (t: Toast) => void;
  online: boolean;
  burst: number;
  importStock: (rows: StockItem[]) => void;
}

const C = createContext<Ctx | null>(null);
export const useApp = () => {
  const c = useContext(C);
  if (!c) throw new Error('useApp outside provider');
  return c;
};

export function AppProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<AppData>(load);
  const [me, setMe] = useState<string | null>(() => {
    try {
      return sessionStorage.getItem(SESSION);
    } catch {
      return null;
    }
  });
  const [page, setPage] = useState<Page>(() => {
    const h = location.hash.slice(1) as Page;
    return (['dashboard', 'stock', 'search', 'requests', 'exchange', 'insights', 'impact', 'map', 'invoices', 'members', 'settings'] as Page[]).includes(h) ? h : 'dashboard';
  });
  const [focus, setFocus] = useState<string | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [burst, setBurst] = useState(0);
  const [online, setOnline] = useState(typeof navigator === 'undefined' ? true : navigator.onLine);
  const dataRef = useRef(data);
  dataRef.current = data;
  const toastRef = useRef<((text: string, tone?: Toast['tone']) => void) | null>(null);
  const urRef = useRef(false);
  urRef.current = data.settings.lang === 'ur';

  // Save every change (best effort).
  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(data));
    } catch {
      /* storage full or blocked */
    }
  }, [data]);

  useEffect(() => {
    try {
      if (me) sessionStorage.setItem(SESSION, me);
      else sessionStorage.removeItem(SESSION);
    } catch {
      /* ignore */
    }
  }, [me]);

  // Language + theme on the page root.
  const ur = data.settings.lang === 'ur';
  useEffect(() => {
    const root = document.documentElement;
    root.lang = ur ? 'ur' : 'en';
    root.dir = ur ? 'rtl' : 'ltr';
    root.classList.toggle('big', !!data.settings.bigText);
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () => root.classList.toggle('dark', data.settings.theme === 'dark' || (data.settings.theme === 'system' && mq.matches));
    apply();
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, [ur, data.settings.theme, data.settings.bigText]);

  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    const hash = () => {
      const h = location.hash.slice(1) as Page;
      if (h) setPage(h);
    };
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    window.addEventListener('hashchange', hash);
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
      window.removeEventListener('hashchange', hash);
    };
  }, []);

  // Auto-lock after inactivity.
  useEffect(() => {
    if (!me || !data.settings.autoLockMinutes) return;
    let timer = window.setTimeout(() => setMe(null), data.settings.autoLockMinutes * 60_000);
    const reset = () => {
      clearTimeout(timer);
      timer = window.setTimeout(() => setMe(null), data.settings.autoLockMinutes * 60_000);
    };
    const evs = ['pointerdown', 'keydown', 'scroll'];
    evs.forEach((e) => window.addEventListener(e, reset, { passive: true }));
    return () => {
      clearTimeout(timer);
      evs.forEach((e) => window.removeEventListener(e, reset));
    };
  }, [me, data.settings.autoLockMinutes]);


  // Live demo mode: now and then a neighbour sends a request, so the demo feels alive.
  useEffect(() => {
    if (!me || !data.settings.live) return;
    const timer = window.setInterval(() => {
      const d0 = dataRef.current;
      const open = d0.requests.filter((r) => r.supplierId === me && r.status === 'pending').length;
      if (open >= 3) return;
      const mine = d0.stock.filter((s) => s.pharmacyId === me && available(s) >= 3 && daysLeft(s.expiry) > 14 && isShareable(d0.medicines.find((m) => m.id === s.medicineId)!.category));
      const others = d0.pharmacies.filter((p) => p.id !== me && p.active);
      if (!mine.length || !others.length) return;
      const s = mine[Math.floor(Math.random() * mine.length)];
      const from = others[Math.floor(Math.random() * others.length)];
      if (d0.requests.some((r) => r.requesterId === from.id && r.stockId === s.id && ['pending', 'accepted', 'ready'].includes(r.status))) return;
      const med = d0.medicines.find((m) => m.id === s.medicineId)!;
      const qty = Math.max(1, Math.min(available(s) - 1, 2 + Math.floor(Math.random() * 6)));
      const now = new Date().toISOString();
      setData((prev) => {
        const d = structuredClone(prev);
        d.requests.unshift({
          id: uid(), code: `TR-${d.seq++}`, requesterId: from.id, supplierId: me, medicineId: s.medicineId, stockId: s.id, qty,
          urgency: Math.random() < 0.35 ? 'urgent' : 'normal', status: 'pending', pickupCode: pin4(), assistantName: 'Pharmacy assistant',
          unitPrice: med.unitPrice, createdAt: now, updatedAt: now, history: [{ status: 'pending', at: now, by: from.id }],
        });
        d.notifications.unshift({ id: uid(), pharmacyId: me, text: `${from.name} requests ${qty} × ${med.name}`, textUr: `${from.nameUr} کو ${med.name} کی ${qty} یونٹس چاہییں`, at: now, read: false, page: 'requests' });
        return d;
      });
      toastRef.current?.(`${tr('liveNew', urRef.current)}: ${qty} × ${med.name}`, 'warn');
    }, 25_000);
    return () => clearInterval(timer);
  }, [me, data.settings.live]);

  const t = useCallback((k: Key) => tr(k, ur), [ur]);

  const toast = useCallback((text: string, tone: Toast['tone'] = 'ok', undo?: AppData) => {
    const id = uid();
    setToasts((ts) => [...ts.slice(-3), { id, text, tone, undo }]);
    window.setTimeout(() => setToasts((ts) => ts.filter((x) => x.id !== id)), undo ? 7000 : 4000);
  }, []);
  toastRef.current = toast;
  const dismiss = useCallback((id: string) => setToasts((ts) => ts.filter((x) => x.id !== id)), []);

  /** Apply a change to a copy of the data, plus an audit line. */
  const mutate = useCallback(
    (fn: (d: AppData) => void, action?: string) => {
      setData((prev) => {
        const d = structuredClone(prev);
        fn(d);
        if (action && me) d.audit.unshift({ id: uid(), at: new Date().toISOString(), pharmacyId: me, action });
        d.audit = d.audit.slice(0, 300);
        d.notifications = d.notifications.slice(0, 200);
        return d;
      });
    },
    [me],
  );

  const notify = (d: AppData, pharmacyId: string, text: string, textUr: string, page: Page = 'requests') =>
    d.notifications.unshift({ id: uid(), pharmacyId, text, textUr, at: new Date().toISOString(), read: false, page });

  const value: Ctx = {
    data,
    me,
    page,
    focus,
    t,
    ur,
    online,
    burst,
    importStock: (rows) => {
      const before = dataRef.current;
      mutate((d) => {
        for (const r of rows) {
          const hit = d.stock.find((x) => x.pharmacyId === r.pharmacyId && x.medicineId === r.medicineId && x.batch === r.batch);
          if (hit) Object.assign(hit, { qty: Math.max(r.qty, hit.reserved), expiry: r.expiry, reorderLevel: r.reorderLevel, avgDailySales: r.avgDailySales });
          else d.stock.unshift(r);
        }
      }, `Imported ${rows.length} stock lines from CSV`);
      toast(`${tr('toastImported', ur)}: ${rows.length}`, 'ok', before);
    },
    toasts,
    toast,
    dismiss,
    go: (p, f) => {
      setPage(p);
      setFocus(f ?? null);
      try {
        history.replaceState(null, '', '#' + p);
      } catch {
        /* sandboxed */
      }
      window.scrollTo({ top: 0 });
    },
    login: (pid, pin) => {
      // Demo lock only. A real launch needs a server with proper accounts.
      if (pin !== '1234' || !data.pharmacies.some((p) => p.id === pid)) return false;
      setMe(pid);
      return true;
    },
    logout: () => setMe(null),
    saveStock: (s) => {
      const before = dataRef.current;
      const exists = before.stock.some((x) => x.id === s.id);
      mutate((d) => {
        if (exists) d.stock = d.stock.map((x) => (x.id === s.id ? s : x));
        else d.stock.unshift(s);
      }, `${exists ? 'Edited' : 'Added'} stock line ${s.batch}`);
      toast(exists ? tr('toastSaved', ur) : tr('toastAdded', ur), 'ok', before);
    },
    removeStock: (id) => {
      const before = dataRef.current;
      const s = before.stock.find((x) => x.id === id);
      if (!s) return;
      if (s.reserved > 0) {
        toast(tr('errReserved', ur), 'err');
        return;
      }
      mutate((d) => {
        d.stock = d.stock.filter((x) => x.id !== id);
      }, `Removed stock line ${s.batch}`);
      toast(tr('toastRemoved', ur), 'warn', before);
    },
    createRequest: ({ stockId, qty, urgency, note, assistantName }) => {
      const d0 = dataRef.current;
      const s = d0.stock.find((x) => x.id === stockId);
      if (!me || !s) return tr('errNotFound', ur);
      const med = d0.medicines.find((m) => m.id === s.medicineId)!;
      if (!isShareable(med.category)) return tr('errRestricted', ur);
      if (s.pharmacyId === me) return tr('errOwn', ur);
      if (!Number.isInteger(qty) || qty < 1 || qty > available(s)) return tr('errQty', ur);
      const open = d0.requests.some((r) => r.requesterId === me && r.stockId === stockId && ['pending', 'accepted', 'ready'].includes(r.status));
      if (open) return tr('errDuplicate', ur);
      const now = new Date().toISOString();
      const myName = d0.pharmacies.find((p) => p.id === me)!;
      mutate((d) => {
        const code = `TR-${d.seq++}`;
        d.requests.unshift({
          id: uid(), code, requesterId: me, supplierId: s.pharmacyId, medicineId: s.medicineId, stockId, qty, urgency,
          status: 'pending', pickupCode: pin4(), assistantName: assistantName.trim().slice(0, 40) || 'Pharmacy assistant',
          unitPrice: med.unitPrice, createdAt: now, updatedAt: now, history: [{ status: 'pending', at: now, by: me }],
          note: note.trim().slice(0, 200) || undefined,
        });
        notify(d, s.pharmacyId, `${myName.name} requests ${qty} × ${med.name}${urgency === 'urgent' ? ' (urgent)' : ''}`, `${myName.nameUr} کو ${med.name} کی ${qty} یونٹس چاہییں`);
      }, `Requested ${qty} × ${med.name}`);
      toast(tr('toastRequested', ur));
      return null;
    },
    advance: (id, to, opts) => {
      const d0 = dataRef.current;
      const r = d0.requests.find((x) => x.id === id);
      if (!me || !r) return tr('errNotFound', ur);
      if (!nextActions(r, me).includes(to)) return tr('errStep', ur);
      const s = d0.stock.find((x) => x.id === r.stockId);
      const med = d0.medicines.find((m) => m.id === r.medicineId)!;
      if (to === 'accepted' && (!s || available(s) < r.qty)) return tr('errQty', ur);
      if (to === 'completed' && opts?.code !== r.pickupCode) return tr('errCode', ur);
      const now = new Date().toISOString();
      mutate((d) => {
        const req = d.requests.find((x) => x.id === id)!;
        const st = d.stock.find((x) => x.id === req.stockId);
        const wasHeld = req.status === 'accepted' || req.status === 'ready';
        req.status = to;
        req.updatedAt = now;
        req.history.push({ status: to, at: now, by: me, note: opts?.note?.trim().slice(0, 200) || undefined });
        if (to === 'accepted' && st) st.reserved += req.qty;
        if ((to === 'cancelled' || to === 'declined') && st && wasHeld) st.reserved = Math.max(0, st.reserved - req.qty);
        if (to === 'completed' && st) {
          st.reserved = Math.max(0, st.reserved - req.qty);
          st.qty = Math.max(0, st.qty - req.qty);
          // Add to the requester's shelf: same batch + expiry keeps traceability.
          const mine = d.stock.find((x) => x.pharmacyId === req.requesterId && x.medicineId === req.medicineId && x.batch === st.batch);
          if (mine) mine.qty += req.qty;
          else
            d.stock.push({ ...st, id: uid(), pharmacyId: req.requesterId, qty: req.qty, reserved: 0,
              reorderLevel: d.stock.find((x) => x.pharmacyId === req.requesterId && x.medicineId === req.medicineId)?.reorderLevel ?? 5,
              avgDailySales: d.stock.find((x) => x.pharmacyId === req.requesterId && x.medicineId === req.medicineId)?.avgDailySales ?? 1 });
          req.invoiceNo = `INV-${d.seq++ + 4000}`;
          const sup = d.pharmacies.find((p) => p.id === req.supplierId);
          if (sup) sup.rating = Math.min(5, Math.round((sup.rating * 0.9 + 5 * 0.1) * 10) / 10);
        }
        const other = me === req.requesterId ? req.supplierId : req.requesterId;
        const words: Record<RequestStatus, [string, string]> = {
          pending: ['sent', 'بھیجی گئی'],
          accepted: ['accepted', 'منظور'],
          ready: ['ready for pickup', 'وصولی کے لیے تیار'],
          completed: ['completed — invoice created', 'مکمل — انوائس تیار'],
          declined: ['declined', 'نامنظور'],
          cancelled: ['cancelled', 'منسوخ'],
        };
        notify(d, other, `${req.code} ${med.name}: ${words[to][0]}`, `${req.code} ${med.name}: ${words[to][1]}`, to === 'completed' ? 'invoices' : 'requests');
      }, `${r.code} → ${to}`);
      toast(tr(('st_' + to) as Key, ur));
      if (to === 'completed') setBurst((b) => b + 1);
      return null;
    },
    readAll: () => mutate((d) => d.notifications.forEach((n) => n.pharmacyId === me && (n.read = true))),
    readOne: (id) => mutate((d) => {
      const n = d.notifications.find((x) => x.id === id);
      if (n) n.read = true;
    }),
    setSettings: (s) => mutate((d) => Object.assign(d.settings, s)),
    setActive: (pid, active) =>
      mutate((d) => {
        const p = d.pharmacies.find((x) => x.id === pid);
        if (p) p.active = active;
      }, `${active ? 'Re-joined' : 'Paused membership in'} the network`),
    importData: (x) => {
      const err = validateBackup(x);
      if (err) return err;
      const before = dataRef.current;
      setData(x as AppData);
      toast(tr('toastRestored', ur), 'ok', before);
      return null;
    },
    reset: () => {
      const before = dataRef.current;
      const fresh = createSeed();
      fresh.settings = { ...before.settings };
      setData(fresh);
      toast(tr('toastReset', ur), 'warn', before);
    },
    undo: (tt) => {
      if (tt.undo) setData(tt.undo);
      setToasts((ts) => ts.filter((x) => x.id !== tt.id));
    },
  };

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const memo = useMemo(() => value, [data, me, page, focus, toasts, online, ur, burst]);
  return <C.Provider value={memo}>{children}</C.Provider>;
}
