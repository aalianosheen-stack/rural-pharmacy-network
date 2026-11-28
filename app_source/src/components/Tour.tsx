// First-time guided tour (4 short cards) and the keyboard-shortcut help sheet.
import { useState } from 'react';
import { ArrowLeft, ArrowRight, KeyRound, Recycle, Search, Sparkles } from 'lucide-react';
import { useApp } from '../store';
import { Button, Modal, cx } from './ui';
import VillageScene from './Scene';
import type { Key } from '../i18n';

export function Tour({ onClose }: { onClose: () => void }) {
  const { t, setSettings, go } = useApp();
  const [i, setI] = useState(0);
  const steps: { icon: React.ReactNode; title: Key; text: Key }[] = [
    { icon: <Sparkles />, title: 'tour1T', text: 'tour1' },
    { icon: <Search />, title: 'tour2T', text: 'tour2' },
    { icon: <KeyRound />, title: 'tour3T', text: 'tour3' },
    { icon: <Recycle />, title: 'tour4T', text: 'tour4' },
  ];
  const finish = (start?: boolean) => {
    setSettings({ tourDone: true });
    onClose();
    if (start) go('search', 'm1');
  };
  const s = steps[i];
  return (
    <Modal open onClose={() => finish()} title={t('tourTitle')}>
      <div className="-mx-5 -mt-2 mb-4 overflow-hidden sm:-mx-6">
        <VillageScene variant="banner" className="h-32 w-full" />
      </div>
      <div className="flex items-start gap-3" aria-live="polite">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-amber text-charcoal">{s.icon}</span>
        <div>
          <p className="text-lg font-bold">{t(s.title)}</p>
          <p className="mt-1 text-[15px] text-slate-600 dark:text-slate-300">{t(s.text)}</p>
        </div>
      </div>
      <div className="mt-5 flex items-center gap-1.5" aria-hidden>
        {steps.map((_, k) => <span key={k} className={cx('h-2 rounded-full transition-all', k === i ? 'w-6 bg-brand dark:bg-amber' : 'w-2 bg-brand-100 dark:bg-night-3')} />)}
        <span className="ms-auto text-xs text-slate-500">{i + 1} / {steps.length}</span>
      </div>
      <div className="mt-4 flex justify-between gap-2">
        {i > 0 ? <Button tone="ghost" onClick={() => setI(i - 1)}><ArrowLeft size={16} className="rtl:rotate-180" />{t('back')}</Button> : <Button tone="ghost" onClick={() => finish()}>{t('skip')}</Button>}
        {i < steps.length - 1 ? <Button onClick={() => setI(i + 1)}>{t('next')}<ArrowRight size={16} className="rtl:rotate-180" /></Button> : <Button tone="amber" onClick={() => finish(true)}>{t('tourStart')}</Button>}
      </div>
    </Modal>
  );
}

export function Shortcuts({ onClose }: { onClose: () => void }) {
  const { t } = useApp();
  const rows: [string, Key][] = [
    ['Ctrl K  /  /', 'scSearch'],
    ['1 … 9', 'scPages'],
    ['?', 'scHelp'],
    ['Shift L', 'scLock'],
    ['Esc', 'scClose'],
  ];
  return (
    <Modal open onClose={onClose} title={t('shortcuts')}>
      <ul className="divide-y divide-brand-100 dark:divide-night-3">
        {rows.map(([k, d]) => (
          <li key={k} className="flex items-center justify-between gap-4 py-2.5 text-sm">
            <span>{t(d)}</span>
            <kbd className="rounded-lg border border-brand-100 bg-cream px-2 py-1 font-mono text-xs dark:border-night-3 dark:bg-night" dir="ltr">{k}</kbd>
          </li>
        ))}
      </ul>
    </Modal>
  );
}
