// Sign-in: choose your store, enter the PIN. (Demo lock — PIN 1234 for every store.)
import { useState } from 'react';
import { Languages, Lock, ShieldCheck } from 'lucide-react';
import { useApp } from '../store';
import { Button, cx, inputCls, Logo } from '../components/ui';
import VillageScene from '../components/Scene';

export default function LockScreen() {
  const { data, login, t, ur, setSettings } = useApp();
  const [pid, setPid] = useState('p1');
  const [pin, setPin] = useState('');
  const [err, setErr] = useState('');
  const [tries, setTries] = useState(0);
  const blocked = tries >= 5;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (blocked) return;
    if (!/^\d{4}$/.test(pin)) return setErr(t('pinFormat'));
    if (!login(pid, pin)) {
      setTries((n) => n + 1);
      setPin('');
      setErr(t('pinWrong'));
    }
  };

  return (
    <div className={cx('min-h-screen bg-brand text-cream', ur && 'font-urdu')}>
      <div className="mx-auto grid min-h-screen max-w-6xl items-center gap-10 px-5 py-10 lg:grid-cols-[1.1fr_1fr]">
        <section>
          <div className="flex items-center gap-3">
            <Logo size={52} />
            <button onClick={() => setSettings({ lang: ur ? 'en' : 'ur' })} className="ms-auto flex h-10 items-center gap-2 rounded-xl bg-white/10 px-3 text-sm font-semibold hover:bg-white/20 lg:hidden">
              <Languages size={16} /> {ur ? 'English' : 'اردو'}
            </button>
          </div>
          <h1 className="mt-6 text-[34px] font-extrabold leading-[1.08] tracking-tight sm:text-5xl [text-wrap:balance]">{t('appName')}</h1>
          <p className="mt-4 max-w-xl text-lg text-cream/80">{t('heroSub')}</p>
          <div className="relative mt-7 overflow-hidden rounded-[28px] shadow-2xl ring-1 ring-white/10">
            <VillageScene night={document.documentElement.classList.contains('dark')} className="block h-56 w-full sm:h-72" />
            <div className="absolute inset-x-0 bottom-0 flex flex-wrap gap-2 bg-gradient-to-t from-black/45 to-transparent p-4 text-xs font-semibold text-cream">
              {[t('chip1'), t('chip2'), t('chip3')].map((c) => <span key={c} className="rounded-full bg-black/30 px-3 py-1 backdrop-blur">{c}</span>)}
            </div>
          </div>
          <p className="mt-4 inline-block font-urdu text-xl text-amber" dir="rtl">مقامی مسائل کا مقامی حل</p>
          <p className="block text-sm text-cream/70">Local problems require local solutions.</p>
        </section>

        <form onSubmit={submit} className="rounded-3xl bg-cream p-6 text-charcoal shadow-2xl sm:p-8">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-extrabold">{t('signIn')}</h2>
            <button type="button" onClick={() => setSettings({ lang: ur ? 'en' : 'ur' })} className="hidden h-10 items-center gap-2 rounded-xl px-3 text-sm font-semibold text-brand hover:bg-brand-50 lg:flex">
              <Languages size={16} /> {ur ? 'English' : 'اردو'}
            </button>
          </div>
          <p className="mt-1 text-sm text-slate-600">{t('chooseStore')}</p>
          <div className="mt-4 grid max-h-[46vh] gap-2 overflow-y-auto pe-1">
            {data.pharmacies.map((p) => (
              <label key={p.id} className={cx('flex cursor-pointer items-center gap-3 rounded-2xl border-2 p-3 transition', pid === p.id ? 'border-brand bg-white' : 'border-transparent bg-white/60 hover:bg-white')}>
                <input type="radio" name="store" value={p.id} checked={pid === p.id} onChange={() => setPid(p.id)} className="sr-only" />
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-amber font-bold">{p.owner[0]}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-bold">{ur ? p.nameUr : p.name}</span>
                  <span className="block text-xs text-slate-500">{p.owner} · {ur ? p.villageUr : p.village}</span>
                </span>
                {pid === p.id && <ShieldCheck size={20} className="text-brand" />}
              </label>
            ))}
          </div>
          <label className="mt-5 block">
            <span className="mb-1.5 block text-sm font-semibold">{t('pin')}</span>
            <input
              className={cx(inputCls, 'text-center text-2xl tracking-[.6em]')} inputMode="numeric" autoComplete="off" type="password" maxLength={4}
              value={pin} onChange={(e) => { setPin(e.target.value.replace(/\D/g, '')); setErr(''); }} aria-describedby="pinhelp" disabled={blocked}
            />
          </label>
          <p id="pinhelp" className={cx('mt-2 text-sm', err ? 'font-semibold text-red-600' : 'text-slate-500')} role={err ? 'alert' : undefined}>
            {blocked ? t('pinBlocked') : err || t('pinDemo')}
          </p>
          <Button className="mt-4 w-full" disabled={blocked || pin.length !== 4}><Lock size={17} /> {t('unlock')}</Button>
          <p className="mt-4 rounded-xl bg-brand-50 p-3 text-xs text-brand">{t('privacyNote')}</p>
        </form>
      </div>
    </div>
  );
}
