// Settings: language, theme, auto-lock, backup / restore, reset, rules and the audit log.
import { useRef, useState } from 'react';
import { Copy, Download, Radio, RotateCcw, ShieldCheck, Sparkles, Type, Upload } from 'lucide-react';
import { Tour } from '../components/Tour';
import { useApp } from '../store';
import { Button, Card, Field, Modal, PageHead, cx, inputCls } from '../components/ui';
import { timeAgo } from '../App';
import { saveTextFile } from '../lib/logic';

export default function SettingsPage() {
  const { data, me, t, ur, setSettings, importData, reset, toast } = useApp();
  const file = useRef<HTMLInputElement>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [tour, setTour] = useState(false);
  const json = () => JSON.stringify(data, null, 1);

  const download = async () => {
    try {
      await saveTextFile(`pharmacy-network-backup-${new Date().toLocaleDateString('en-CA')}.json`, json(), 'application/json');
    } catch {
      toast(t('errDownload'), 'err');
    }
  };
  const onFile = async (f?: File) => {
    if (!f) return;
    if (f.size > 5_000_000) return toast(t('errBig'), 'err');
    try {
      const err = importData(JSON.parse(await f.text()));
      if (err) toast(err, 'err');
    } catch {
      toast(t('errJson'), 'err');
    } finally {
      if (file.current) file.current.value = '';
    }
  };
  const seg = 'flex h-11 flex-1 items-center justify-center rounded-xl text-sm font-bold';

  return (
    <>
      <PageHead title={t('navSettings')} sub={t('settingsSub')} />
      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="space-y-5 p-5">
          <div role="group" aria-label={t('language')}>
            <span className="mb-1.5 block text-sm font-semibold text-charcoal/80 dark:text-cream/80">{t('language')}</span>
            <div className="flex gap-1 rounded-2xl bg-brand-50 p-1 dark:bg-night-3">
              <button className={cx(seg, !ur && 'bg-white shadow dark:bg-night-2')} onClick={() => setSettings({ lang: 'en' })}>English</button>
              <button className={cx(seg, 'font-urdu', ur && 'bg-white shadow dark:bg-night-2')} onClick={() => setSettings({ lang: 'ur' })}>اردو</button>
            </div>
          </div>
          <div role="group" aria-label={t('theme')}>
            <span className="mb-1.5 block text-sm font-semibold text-charcoal/80 dark:text-cream/80">{t('theme')}</span>
            <div className="flex gap-1 rounded-2xl bg-brand-50 p-1 dark:bg-night-3">
              {(['light', 'dark', 'system'] as const).map((x) => (
                <button key={x} className={cx(seg, data.settings.theme === x && 'bg-white shadow dark:bg-night-2')} onClick={() => setSettings({ theme: x })}>{t(('th_' + x) as 'th_light')}</button>
              ))}
            </div>
          </div>
          <Toggle icon={<Type size={18} />} label={t('bigText')} hint={t('bigTextHint')} on={!!data.settings.bigText} onChange={(v) => setSettings({ bigText: v })} />
          <Toggle icon={<Radio size={18} />} label={t('liveMode')} hint={t('liveModeHint')} on={!!data.settings.live} onChange={(v) => setSettings({ live: v })} />
          <Button tone="soft" onClick={() => setTour(true)}><Sparkles size={16} />{t('replayTour')}</Button>
          <Field label={t('autoLock')} hint={t('autoLockHint')}>
            <select className={inputCls} value={data.settings.autoLockMinutes} onChange={(e) => setSettings({ autoLockMinutes: Number(e.target.value) })}>
              {[5, 10, 30, 0].map((m) => <option key={m} value={m}>{m === 0 ? t('never') : `${m} ${t('min')}`}</option>)}
            </select>
          </Field>
        </Card>

        <Card className="p-5">
          <h2 className="font-bold">{t('backup')}</h2>
          <p className="mb-4 text-sm text-slate-500">{t('backupSub')}</p>
          <div className="flex flex-wrap gap-2">
            <Button tone="soft" onClick={download}><Download size={16} />{t('downloadBackup')}</Button>
            <Button tone="soft" onClick={async () => { try { await navigator.clipboard.writeText(json()); toast(t('copied')); } catch { toast(t('errCopy'), 'err'); } }}><Copy size={16} />{t('copy')}</Button>
            <Button tone="soft" onClick={() => file.current?.click()}><Upload size={16} />{t('restore')}</Button>
            <input ref={file} type="file" accept="application/json,.json" className="hidden" onChange={(e) => onFile(e.target.files?.[0])} />
          </div>
          <div className="mt-5 border-t border-brand-100 pt-4 dark:border-night-3">
            <Button tone="ghost" className="text-red-600" onClick={() => setConfirmReset(true)}><RotateCcw size={16} />{t('resetDemo')}</Button>
          </div>
        </Card>

        <Card className="p-5">
          <h2 className="flex items-center gap-2 font-bold"><ShieldCheck size={18} className="text-brand dark:text-amber" />{t('rulesTitle')}</h2>
          <ul className="mt-2 list-disc space-y-1 ps-5 text-sm text-slate-600 dark:text-slate-300">
            <li>{t('rule1')}</li><li>{t('rule2')}</li><li>{t('rule3')}</li><li>{t('rule4')}</li><li>{t('rule5')}</li>
          </ul>
        </Card>

        <Card className="p-5">
          <h2 className="font-bold">{t('auditLog')}</h2>
          <p className="mb-3 text-sm text-slate-500">{t('auditSub')}</p>
          <ul className="max-h-72 space-y-2 overflow-y-auto text-sm">
            {data.audit.filter((a) => a.pharmacyId === me).slice(0, 50).map((a) => (
              <li key={a.id} className="flex justify-between gap-3 border-b border-brand-100/60 pb-2 dark:border-night-3"><span>{a.action}</span><span className="shrink-0 text-xs text-slate-500">{timeAgo(a.at, ur)}</span></li>
            ))}
          </ul>
        </Card>
      </div>
      <p className="mt-4 text-xs text-slate-500">{t('aboutLine')}</p>

      {tour && <Tour onClose={() => setTour(false)} />}
      <Modal open={confirmReset} onClose={() => setConfirmReset(false)} title={t('resetDemo')}>
        <p className="text-sm text-slate-600 dark:text-slate-300">{t('resetText')}</p>
        <div className="mt-5 flex justify-end gap-2">
          <Button tone="ghost" onClick={() => setConfirmReset(false)}>{t('cancel')}</Button>
          <Button tone="danger" onClick={() => { reset(); setConfirmReset(false); }}>{t('resetDemo')}</Button>
        </div>
      </Modal>
    </>
  );
}

function Toggle({ icon, label, hint, on, onChange }: { icon: React.ReactNode; label: string; hint: string; on: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-center gap-3">
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand dark:bg-night-3 dark:text-amber">{icon}</span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold">{label}</p>
        <p className="text-xs text-slate-500">{hint}</p>
      </div>
      <button role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)} className={cx('relative h-8 w-14 shrink-0 rounded-full transition', on ? 'bg-brand dark:bg-amber' : 'bg-slate-300 dark:bg-night-3')}>
        <span className={cx('absolute top-1 h-6 w-6 rounded-full bg-white shadow transition-all', on ? 'start-7' : 'start-1')} />
      </button>
    </div>
  );
}
