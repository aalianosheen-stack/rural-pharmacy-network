// App shell: sidebar, top bar, phone bottom bar, command palette, notifications, toasts.
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  Bell, Boxes, ChartLine, CloudOff, Keyboard, Radio, Trophy, FileText, Home, Languages, Lock, Map as MapIcon, Menu, Moon, Recycle, Search, Settings as Cog, Sun, Truck, Users, X,
} from 'lucide-react';
import { useApp } from './store';
import { Button, cx, Logo } from './components/ui';
import type { Page } from './types';
import type { Key } from './i18n';
import LockScreen from './pages/Lock';
import Dashboard from './pages/Dashboard';
import Stock from './pages/Stock';
import SearchPage from './pages/Search';
import Requests from './pages/Requests';
import Exchange from './pages/Exchange';
import Insights from './pages/Insights';
import Impact from './pages/Impact';
import { Tour, Shortcuts } from './components/Tour';
import { Confetti } from './components/extras';
import MapPage from './pages/MapPage';
import Invoices from './pages/Invoices';
import Members from './pages/Members';
import SettingsPage from './pages/Settings';

const NAV: { id: Page; icon: ReactNode; key: Key }[] = [
  { id: 'dashboard', icon: <Home size={19} />, key: 'navDashboard' },
  { id: 'search', icon: <Search size={19} />, key: 'navSearch' },
  { id: 'requests', icon: <Truck size={19} />, key: 'navRequests' },
  { id: 'stock', icon: <Boxes size={19} />, key: 'navStock' },
  { id: 'exchange', icon: <Recycle size={19} />, key: 'navExchange' },
  { id: 'insights', icon: <ChartLine size={19} />, key: 'navInsights' },
  { id: 'impact', icon: <Trophy size={19} />, key: 'navImpact' },
  { id: 'map', icon: <MapIcon size={19} />, key: 'navMap' },
  { id: 'invoices', icon: <FileText size={19} />, key: 'navInvoices' },
  { id: 'members', icon: <Users size={19} />, key: 'navMembers' },
  { id: 'settings', icon: <Cog size={19} />, key: 'navSettings' },
];

export default function App() {
  const { me } = useApp();
  return me ? <Shell /> : <LockScreen />;
}

function Shell() {
  const { data, me, page, go, t, ur, logout, setSettings, online, toasts, dismiss, undo, burst } = useApp();
  const [tour, setTour] = useState(() => !data.settings.tourDone);
  const [help, setHelp] = useState(false);
  const [palette, setPalette] = useState(false);
  const [bell, setBell] = useState(false);
  const [more, setMore] = useState(false);
  const store = data.pharmacies.find((p) => p.id === me)!;
  const myNotes = data.notifications.filter((n) => n.pharmacyId === me);
  const unread = myNotes.filter((n) => !n.read).length;
  const actionNeeded = data.requests.filter((r) => (r.supplierId === me && (r.status === 'pending' || r.status === 'accepted' || r.status === 'ready'))).length;
  const dark = data.settings.theme === 'dark' || (data.settings.theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPalette((v) => !v);
        return;
      }
      const el = e.target as HTMLElement;
      const typing = el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable);
      if (typing || e.ctrlKey || e.metaKey || e.altKey || document.querySelector('[role=dialog]')) return;
      if (e.key === '/') { e.preventDefault(); setPalette(true); }
      else if (e.key === '?') setHelp(true);
      else if (e.key === 'L' && e.shiftKey) logout();
      else if (/^[1-9]$/.test(e.key)) { const n = NAV[Number(e.key) - 1]; if (n) go(n.id); }
    };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [go, logout]);

  const body = {
    dashboard: <Dashboard />, stock: <Stock />, search: <SearchPage />, requests: <Requests />, exchange: <Exchange />,
    insights: <Insights />, impact: <Impact />, map: <MapPage />, invoices: <Invoices />, members: <Members />, settings: <SettingsPage />,
  }[page] ?? <Dashboard />;

  return (
    <div className={cx('min-h-screen bg-cream dark:bg-night text-charcoal dark:text-cream', ur && 'font-urdu')}>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:start-2 focus:z-50 focus:rounded-lg focus:bg-amber focus:px-3 focus:py-2">Skip to content</a>
      {/* Sidebar (desktop) */}
      <aside className="fixed inset-y-0 start-0 z-30 hidden w-64 flex-col bg-brand text-cream lg:flex">
        <div className="flex items-center gap-3 px-5 py-5">
          <Logo size={40} />
          <div className="leading-tight">
            <p className="font-extrabold">{t('appShort')}</p>
            <p className="text-xs text-cream/70">{t('tagline')}</p>
          </div>
        </div>
        <nav className="flex-1 space-y-1 overflow-y-auto px-3" aria-label="Main">
          {NAV.map((n) => (
            <button
              key={n.id}
              onClick={() => go(n.id)}
              aria-current={page === n.id ? 'page' : undefined}
              className={cx('flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-[15px] font-semibold transition', page === n.id ? 'bg-cream text-brand' : 'text-cream/85 hover:bg-white/10')}
            >
              {n.icon}
              <span className="flex-1 text-start">{t(n.key)}</span>
              {n.id === 'requests' && actionNeeded > 0 && <span className="rounded-full bg-amber px-2 text-xs font-bold text-charcoal">{actionNeeded}</span>}
            </button>
          ))}
        </nav>
        <div className="m-3 rounded-2xl bg-white/10 p-3 text-xs text-cream/80">
          <p className="font-bold text-cream">{t('rulesTitle')}</p>
          <p className="mt-1">{t('rulesShort')}</p>
        </div>
      </aside>

      <div className="lg:ps-64">
        {/* Top bar */}
        <header className="sticky top-0 z-20 border-b border-brand-100/70 bg-cream/85 backdrop-blur dark:border-night-3 dark:bg-night/85">
          <div className="mx-auto flex h-16 max-w-6xl items-center gap-2 px-4 sm:px-6">
            <div className="flex items-center gap-2 lg:hidden"><Logo size={32} /></div>
            <button onClick={() => setPalette(true)} className="flex h-10 min-w-0 flex-1 items-center gap-2 rounded-xl border border-brand-100 bg-white px-3 text-sm text-slate-500 hover:border-brand dark:border-night-3 dark:bg-night-2 sm:max-w-md">
              <Search size={16} /> <span className="truncate">{t('paletteHint')}</span>
              <kbd className="ms-auto hidden rounded-md border border-brand-100 px-1.5 text-[11px] dark:border-night-3 sm:inline">Ctrl K</kbd>
            </button>
            {!online && <span className="hidden items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-xs font-semibold text-[#7a4a00] sm:flex"><CloudOff size={14} />{t('offline')}</span>}
            {data.settings.live && <span className="hidden items-center gap-1.5 rounded-full bg-brand px-2.5 py-1 text-xs font-semibold text-cream md:flex"><Radio size={13} className="animate-pulse text-amber" />{t('liveOn')}</span>}
            <span className="hidden sm:block"><IconBtn label={t('shortcuts')} onClick={() => setHelp(true)}><Keyboard size={19} /></IconBtn></span>
            <IconBtn label={t('language')} onClick={() => setSettings({ lang: ur ? 'en' : 'ur' })}><Languages size={19} /></IconBtn>
            <IconBtn label={t('theme')} onClick={() => setSettings({ theme: dark ? 'light' : 'dark' })}>{dark ? <Sun size={19} /> : <Moon size={19} />}</IconBtn>
            <div className="relative">
              <IconBtn label={t('notifications')} onClick={() => setBell((v) => !v)}>
                <Bell size={19} />
                {unread > 0 && <span className="absolute -top-0.5 -end-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-amber px-1 text-[11px] font-bold text-charcoal">{unread}</span>}
              </IconBtn>
              {bell && <Notifications onClose={() => setBell(false)} />}
            </div>
            <button onClick={logout} className="hidden items-center gap-2 rounded-xl px-2 py-1.5 hover:bg-brand-50 dark:hover:bg-night-3 sm:flex" title={t('lockSwitch')}>
              <span className="grid h-9 w-9 place-items-center rounded-full bg-amber font-bold text-charcoal">{store.owner[0]}</span>
              <span className="max-w-[10rem] text-start text-sm leading-tight">
                <span className="block truncate font-bold">{ur ? store.nameUr : store.name}</span>
                <span className="flex items-center gap-1 text-xs text-slate-500"><Lock size={11} />{t('lockSwitch')}</span>
              </span>
            </button>
          </div>
        </header>

        <main id="main" className="mx-auto max-w-6xl px-4 pb-28 pt-6 sm:px-6 lg:pb-12">
          <div key={page} className="animate-up">{body}</div>
        </main>
      </div>

      {/* Bottom bar (phone) */}
      <nav className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-brand-100 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur dark:border-night-3 dark:bg-night-2/95 lg:hidden" aria-label="Main">
        {NAV.slice(0, 4).map((n) => (
          <button key={n.id} onClick={() => go(n.id)} aria-current={page === n.id ? 'page' : undefined} className={cx('relative flex h-16 flex-col items-center justify-center gap-1 text-[11px] font-semibold', page === n.id ? 'text-brand dark:text-amber' : 'text-slate-500')}>
            {n.icon}
            {t(n.key)}
            {n.id === 'requests' && actionNeeded > 0 && <span className="absolute top-2 ms-6 h-2.5 w-2.5 rounded-full bg-amber" />}
          </button>
        ))}
        <button onClick={() => setMore(true)} className="flex h-16 flex-col items-center justify-center gap-1 text-[11px] font-semibold text-slate-500"><Menu size={19} />{t('more')}</button>
      </nav>

      {more && (
        <div className="fixed inset-0 z-40 lg:hidden" onClick={() => setMore(false)}>
          <div className="absolute inset-0 bg-charcoal/40" />
          <div className="absolute inset-x-0 bottom-0 rounded-t-3xl bg-white p-4 pb-8 dark:bg-night-2 animate-up" onClick={(e) => e.stopPropagation()}>
            <div className="mb-3 flex items-center justify-between">
              <p className="font-bold">{ur ? store.nameUr : store.name}</p>
              <button onClick={() => setMore(false)} aria-label="Close" className="grid h-10 w-10 place-items-center rounded-full hover:bg-brand-50"><X size={18} /></button>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {NAV.slice(4).map((n) => (
                <button key={n.id} onClick={() => { go(n.id); setMore(false); }} className="flex flex-col items-center gap-1.5 rounded-2xl bg-brand-50 p-3 text-xs font-semibold text-brand dark:bg-night-3 dark:text-cream">{n.icon}{t(n.key)}</button>
              ))}
              <button onClick={logout} className="flex flex-col items-center gap-1.5 rounded-2xl bg-amber-100 p-3 text-xs font-semibold text-charcoal"><Lock size={19} />{t('lockSwitch')}</button>
            </div>
          </div>
        </div>
      )}

      {palette && <Palette onClose={() => setPalette(false)} />}
      {tour && <Tour onClose={() => setTour(false)} />}
      {help && <Shortcuts onClose={() => setHelp(false)} />}
      <Confetti burst={burst} />

      {/* Toasts */}
      <div className="pointer-events-none fixed bottom-20 start-1/2 z-[60] flex w-[min(92vw,420px)] -translate-x-1/2 flex-col gap-2 rtl:translate-x-1/2 lg:bottom-6" aria-live="polite">
        {toasts.map((x) => (
          <div key={x.id} className={cx('pointer-events-auto flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-semibold shadow-2xl animate-up', x.tone === 'err' ? 'bg-red-600 text-white' : x.tone === 'warn' ? 'bg-charcoal text-cream' : 'bg-brand text-cream')}>
            <span className="flex-1">{x.text}</span>
            {x.undo && <button onClick={() => undo(x)} className="rounded-lg bg-white/15 px-2.5 py-1 text-amber hover:bg-white/25">{t('undo')}</button>}
            <button onClick={() => dismiss(x.id)} aria-label="Dismiss" className="opacity-70 hover:opacity-100"><X size={16} /></button>
          </div>
        ))}
      </div>
    </div>
  );
}

function IconBtn({ children, label, onClick }: { children: ReactNode; label: string; onClick: () => void }) {
  return (
    <button onClick={onClick} aria-label={label} title={label} className="relative grid h-10 w-10 shrink-0 place-items-center rounded-xl text-brand hover:bg-brand-50 dark:text-cream dark:hover:bg-night-3">
      {children}
    </button>
  );
}

function Notifications({ onClose }: { onClose: () => void }) {
  const { data, me, t, ur, go, readAll, readOne } = useApp();
  const list = data.notifications.filter((n) => n.pharmacyId === me).slice(0, 20);
  return (
    <>
      <div className="fixed inset-0 z-30" onClick={onClose} />
      <div className="absolute end-0 top-12 z-40 w-[min(92vw,380px)] overflow-hidden rounded-2xl border border-brand-100 bg-white shadow-2xl dark:border-night-3 dark:bg-night-2 animate-up">
        <div className="flex items-center justify-between border-b border-brand-100 px-4 py-3 dark:border-night-3">
          <p className="font-bold">{t('notifications')}</p>
          <Button tone="ghost" size="sm" onClick={readAll}>{t('markAllRead')}</Button>
        </div>
        <ul className="max-h-96 overflow-y-auto">
          {list.length === 0 && <li className="px-4 py-8 text-center text-sm text-slate-500">{t('noNotifications')}</li>}
          {list.map((n) => (
            <li key={n.id}>
              <button
                onClick={() => { readOne(n.id); if (n.page) go(n.page); onClose(); }}
                className={cx('flex w-full gap-3 px-4 py-3 text-start text-sm hover:bg-brand-50 dark:hover:bg-night-3', !n.read && 'bg-amber-100/40 dark:bg-[#2a2410]')}
              >
                <span className={cx('mt-1.5 h-2 w-2 shrink-0 rounded-full', n.read ? 'bg-transparent' : 'bg-amber')} />
                <span className="flex-1">
                  <span className="block">{ur ? n.textUr : n.text}</span>
                  <span className="text-xs text-slate-500">{timeAgo(n.at, ur)}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}

export function timeAgo(iso: string, ur = false) {
  const m = Math.round((Date.now() - new Date(iso).getTime()) / 60_000);
  if (m < 1) return ur ? 'ابھی' : 'just now';
  if (m < 60) return ur ? `${m} منٹ پہلے` : `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return ur ? `${h} گھنٹے پہلے` : `${h} h ago`;
  const d = Math.round(h / 24);
  return ur ? `${d} دن پہلے` : `${d} d ago`;
}

function Palette({ onClose }: { onClose: () => void }) {
  const { data, go, t } = useApp();
  const [q, setQ] = useState('');
  const [i, setI] = useState(0);
  const items = useMemo(() => {
    const pages = NAV.map((n) => ({ id: 'p-' + n.id, label: t(n.key), sub: t('goTo'), run: () => go(n.id) }));
    const meds = data.medicines.map((m) => ({ id: 'm-' + m.id, label: m.name, sub: `${m.generic} · ${t('findInNetwork')}`, run: () => go('search', m.id) }));
    const all = [...pages, ...meds];
    const s = q.trim().toLowerCase();
    return (s ? all.filter((x) => (x.label + ' ' + x.sub).toLowerCase().includes(s)) : all).slice(0, 9);
  }, [q, data.medicines, go, t]);
  useEffect(() => setI(0), [q]);
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center p-4 pt-[12vh]" role="dialog" aria-modal="true" aria-label={t('paletteHint')}>
      <div className="absolute inset-0 bg-charcoal/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-2xl dark:bg-night-2 animate-up">
        <div className="flex items-center gap-2 border-b border-brand-100 px-4 dark:border-night-3">
          <Search size={18} className="text-brand dark:text-amber" />
          <input
            autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('paletteHint')} maxLength={60}
            onKeyDown={(e) => {
              if (e.key === 'Escape') onClose();
              if (e.key === 'ArrowDown') { e.preventDefault(); setI((v) => Math.min(items.length - 1, v + 1)); }
              if (e.key === 'ArrowUp') { e.preventDefault(); setI((v) => Math.max(0, v - 1)); }
              if (e.key === 'Enter' && items[i]) { items[i].run(); onClose(); }
            }}
            className="h-14 flex-1 bg-transparent text-[16px] outline-none"
            aria-label={t('paletteHint')}
          />
        </div>
        <ul className="max-h-80 overflow-y-auto p-2">
          {items.map((x, k) => (
            <li key={x.id}>
              <button onMouseEnter={() => setI(k)} onClick={() => { x.run(); onClose(); }} className={cx('flex w-full flex-col rounded-xl px-3 py-2.5 text-start', k === i && 'bg-brand-50 dark:bg-night-3')}>
                <span className="font-semibold">{x.label}</span>
                <span className="text-xs text-slate-500">{x.sub}</span>
              </button>
            </li>
          ))}
          {items.length === 0 && <li className="px-3 py-6 text-center text-sm text-slate-500">{t('noResults')}</li>}
        </ul>
      </div>
    </div>
  );
}
