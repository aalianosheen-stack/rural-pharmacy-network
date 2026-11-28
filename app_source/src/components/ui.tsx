// Reusable building blocks: buttons, cards, badges, dialogs, charts.
import { useEffect, useRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { daysLeft, expiryLevel } from '../lib/logic';
import { useApp } from '../store';
import type { RequestStatus } from '../types';
import type { Key } from '../i18n';

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ');

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & { tone?: 'primary' | 'ghost' | 'amber' | 'danger' | 'soft'; size?: 'sm' | 'md' };
export function Button({ tone = 'primary', size = 'md', className, ...p }: BtnProps) {
  return (
    <button
      {...p}
      className={cx(
        'inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition active:scale-[.98] disabled:opacity-50 disabled:pointer-events-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber',
        size === 'sm' ? 'h-9 px-3 text-sm' : 'h-11 px-4 text-[15px]',
        tone === 'primary' && 'bg-brand text-cream hover:bg-brand-600 shadow-sm',
        tone === 'amber' && 'bg-amber text-charcoal hover:bg-amber-600',
        tone === 'ghost' && 'text-brand dark:text-brand-100 hover:bg-brand-50 dark:hover:bg-night-3',
        tone === 'soft' && 'bg-brand-50 text-brand hover:bg-brand-100 dark:bg-night-3 dark:text-brand-100 dark:hover:bg-night-2',
        tone === 'danger' && 'bg-red-600 text-white hover:bg-red-700',
        className,
      )}
    />
  );
}

export function Card({ children, className, ...p }: { children: ReactNode; className?: string } & React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div {...p} className={cx('rounded-2xl shadow-card', /\bbg-/.test(className ?? '') ? '' : 'bg-white dark:bg-night-2 border border-brand-100/70 dark:border-night-3', className)}>
      {children}
    </div>
  );
}

export function Badge({ children, tone = 'green' }: { children: ReactNode; tone?: 'green' | 'amber' | 'red' | 'gray' | 'blue' }) {
  const map = {
    green: 'bg-brand-50 text-brand dark:bg-brand-900 dark:text-brand-100',
    amber: 'bg-amber-100 text-[#7a4a00] dark:bg-[#3a2a0c] dark:text-amber',
    red: 'bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-300',
    gray: 'bg-slate-100 text-slate-600 dark:bg-night-3 dark:text-slate-300',
    blue: 'bg-sky-50 text-sky-700 dark:bg-sky-950 dark:text-sky-300',
  };
  return <span className={cx('inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold', map[tone])}>{children}</span>;
}

export function ExpiryBadge({ iso }: { iso: string }) {
  const { t } = useApp();
  const lvl = expiryLevel(iso);
  const d = daysLeft(iso);
  const tone = lvl === 'expired' ? 'red' : lvl === 'critical' ? 'red' : lvl === 'soon' ? 'amber' : 'green';
  return <Badge tone={tone}>{lvl === 'expired' ? t('expired') : `${d} ${t('daysShort')}`}</Badge>;
}

export function StatusBadge({ s }: { s: RequestStatus }) {
  const { t } = useApp();
  const tone = ({ pending: 'amber', accepted: 'blue', ready: 'blue', completed: 'green', declined: 'red', cancelled: 'gray' } as const)[s];
  return <Badge tone={tone}>{t(('s_' + s) as Key)}</Badge>;
}

export function Modal({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', k);
    setTimeout(() => ref.current?.querySelector<HTMLElement>('input,select,textarea,button:not([data-close])')?.focus(), 30);
    return () => {
      window.removeEventListener('keydown', k);
      prev?.focus?.();
    };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-6" role="dialog" aria-modal="true" aria-label={title}>
      <div className="absolute inset-0 bg-charcoal/50 backdrop-blur-sm animate-fade" onClick={onClose} />
      <div ref={ref} className={cx('relative w-full max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-white dark:bg-night-2 p-5 sm:p-6 shadow-2xl animate-up', wide ? 'sm:max-w-2xl' : 'sm:max-w-md')}>
        <div className="mb-4 flex items-start justify-between gap-4">
          <h2 className="text-lg font-bold text-charcoal dark:text-cream">{title}</h2>
          <button data-close onClick={onClose} aria-label="Close" className="grid h-9 w-9 shrink-0 place-items-center rounded-full hover:bg-brand-50 dark:hover:bg-night-3">
            <X size={18} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-semibold text-charcoal/80 dark:text-cream/80">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-slate-500 dark:text-slate-400">{hint}</span>}
    </label>
  );
}

export const inputCls =
  'w-full h-11 rounded-xl border border-brand-100 dark:border-night-3 bg-white dark:bg-night px-3 text-[16px] text-charcoal dark:text-cream placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber';

export function Empty({ icon, title, text, action }: { icon: ReactNode; title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 px-6 py-14 text-center">
      <div className="grid h-14 w-14 place-items-center rounded-2xl bg-brand-50 text-brand dark:bg-night-3 dark:text-brand-100">{icon}</div>
      <p className="font-bold text-charcoal dark:text-cream">{title}</p>
      {text && <p className="max-w-sm text-sm text-slate-500 dark:text-slate-400">{text}</p>}
      {action}
    </div>
  );
}

export function PageHead({ title, sub, right }: { title: string; sub?: string; right?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl sm:text-[28px] font-extrabold leading-tight tracking-tight text-charcoal dark:text-cream">{title}</h1>
        {sub && <p className="mt-1 text-[15px] text-slate-600 dark:text-slate-400">{sub}</p>}
      </div>
      {right && <div className="flex flex-wrap gap-2">{right}</div>}
    </div>
  );
}

/** Brand mark: a pharmacy cross made of 5 connected dots. */
export function Logo({ size = 36 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden>
      <rect width="40" height="40" rx="11" fill="#0F5132" />
      <g stroke="#F2A93B" strokeWidth="2.2" strokeLinecap="round">
        <line x1="20" y1="9" x2="20" y2="31" />
        <line x1="9" y1="20" x2="31" y2="20" />
      </g>
      {[[20, 9], [20, 31], [9, 20], [31, 20]].map(([x, y]) => (
        <circle key={`${x}${y}`} cx={x} cy={y} r="3.6" fill="#F2A93B" />
      ))}
      <circle cx="20" cy="20" r="4.4" fill="#FFF6E5" />
    </svg>
  );
}

/** Vertical bar chart drawn with plain HTML so it never breaks on small screens. */
export function Bars({ values, labels, highlightFrom, unit }: { values: number[]; labels: string[]; highlightFrom?: number; unit?: string }) {
  const max = Math.max(1, ...values);
  return (
    <div className="flex h-44 items-end gap-1.5 sm:gap-2.5" role="img" aria-label={values.map((v, i) => `${labels[i]}: ${v}${unit ?? ''}`).join(', ')}>
      {values.map((v, i) => {
        const fc = highlightFrom !== undefined && i >= highlightFrom;
        return (
          <div key={i} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
            <span className="text-[11px] font-semibold tabular-nums text-slate-500 dark:text-slate-400">{v}</span>
            <div
              className={cx('w-full rounded-t-lg transition-all duration-700', fc ? 'bg-amber/70 bg-[repeating-linear-gradient(135deg,transparent_0_4px,rgba(255,255,255,.35)_4px_8px)]' : 'bg-brand dark:bg-brand-600')}
              style={{ height: `${Math.max(3, (v / max) * 100)}%` }}
            />
            <span className="text-[11px] text-slate-500 dark:text-slate-400">{labels[i]}</span>
          </div>
        );
      })}
    </div>
  );
}

export function Meter({ pct, tone = 'green' }: { pct: number; tone?: 'green' | 'amber' | 'red' }) {
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-brand-50 dark:bg-night-3">
      <div className={cx('h-full rounded-full transition-all duration-700', tone === 'green' ? 'bg-brand dark:bg-brand-100' : tone === 'amber' ? 'bg-amber' : 'bg-red-500')} style={{ width: `${Math.min(100, Math.max(0, pct))}%` }} />
    </div>
  );
}
