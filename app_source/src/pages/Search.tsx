// Network Search: find a medicine in nearby member stores, ranked by a smart match score.
import { useMemo, useState } from 'react';
import { Lock, MapPin, Mic, Search as SearchIcon, Sparkles, Star } from 'lucide-react';
import { useApp } from '../store';
import { Badge, Button, Card, Empty, ExpiryBadge, Meter, PageHead, cx, inputCls } from '../components/ui';
import RequestModal from '../components/RequestModal';
import { available, findMatches, inFrame, isShareable, type Match } from '../lib/logic';
import type { Key } from '../i18n';

export default function SearchPage() {
  const { data, me, t, ur, focus, toast } = useApp();
  const [listening, setListening] = useState(false);
  type Rec = { lang: string; interimResults: boolean; onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void; onerror: () => void; onend: () => void; start: () => void };
  const SR = inFrame ? undefined : (window as unknown as { SpeechRecognition?: new () => Rec; webkitSpeechRecognition?: new () => Rec }).SpeechRecognition
    ?? (window as unknown as { webkitSpeechRecognition?: new () => Rec }).webkitSpeechRecognition;
  const listen = () => {
    if (!SR) return;
    try {
      const rec = new SR();
      rec.lang = ur ? 'ur-PK' : 'en-US';
      rec.interimResults = false;
      rec.onresult = (e) => {
        const said = (e.results[0]?.[0]?.transcript ?? '').slice(0, 60);
        setQ(said);
        setMedId(null);
        const hit = data.medicines.find((m) => said.toLowerCase().includes(m.name.split(' ')[0].toLowerCase()));
        if (hit) { setMedId(hit.id); setQ(hit.name); }
      };
      rec.onerror = () => { setListening(false); toast(t('errVoice'), 'err'); };
      rec.onend = () => setListening(false);
      setListening(true);
      rec.start();
    } catch {
      setListening(false);
      toast(t('errVoice'), 'err');
    }
  };
  const [q, setQ] = useState(() => (focus ? data.medicines.find((m) => m.id === focus)?.name ?? '' : ''));
  const [medId, setMedId] = useState<string | null>(focus);
  const [need, setNeed] = useState(10);
  const [pick, setPick] = useState<Match | null>(null);

  const suggestions = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return data.medicines.slice(0, 8);
    return data.medicines.filter((m) => (m.name + ' ' + m.generic).toLowerCase().includes(s)).slice(0, 8);
  }, [q, data.medicines]);

  const med = medId ? data.medicines.find((m) => m.id === medId) : undefined;
  const matches = med && isShareable(med.category) ? findMatches(data, me!, med.id, need) : [];
  const myQty = med ? data.stock.filter((s) => s.pharmacyId === me && s.medicineId === med.id).reduce((a, s) => a + available(s), 0) : 0;

  return (
    <>
      <PageHead title={t('navSearch')} sub={t('searchSub')} />
      <Card className="p-4 sm:p-5">
        <div className="grid gap-3 sm:grid-cols-[1fr_160px]">
          <div className="relative">
            <SearchIcon size={18} className="absolute start-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              value={q} maxLength={60} onChange={(e) => { setQ(e.target.value); setMedId(null); }}
              placeholder={t('searchPlaceholder')} aria-label={t('searchPlaceholder')} className={cx(inputCls, 'h-12 ps-10 text-[17px]', SR && 'pe-12')}
            />
            {SR && (
              <button type="button" onClick={listen} aria-label={t('voiceSearch')} title={t('voiceSearch')} className={cx('absolute end-1.5 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-lg', listening ? 'animate-pulse bg-amber text-charcoal' : 'text-brand hover:bg-brand-50 dark:text-amber dark:hover:bg-night-3')}>
                <Mic size={18} />
              </button>
            )}
          </div>
          <label className="flex items-center gap-2">
            <span className="text-sm font-semibold whitespace-nowrap">{t('need')}</span>
            <input type="number" min={1} max={999} value={need} onChange={(e) => setNeed(Math.max(1, Math.min(999, Math.floor(Number(e.target.value) || 1))))} className={cx(inputCls, 'h-12 text-center')} aria-label={t('need')} />
          </label>
        </div>
        {!med && (
          <div className="mt-3 flex flex-wrap gap-2">
            {suggestions.map((m) => (
              <button key={m.id} onClick={() => { setMedId(m.id); setQ(m.name); }} className="flex h-9 items-center gap-1.5 rounded-full bg-brand-50 px-3.5 text-sm font-semibold text-brand hover:bg-brand-100 dark:bg-night-3 dark:text-cream">
                {!isShareable(m.category) && <Lock size={12} />}{m.name}
              </button>
            ))}
            {suggestions.length === 0 && <p className="text-sm text-slate-500">{t('noResults')}</p>}
          </div>
        )}
      </Card>

      {!med && <Empty icon={<SearchIcon />} title={t('searchEmpty')} text={t('searchEmptyText')} />}

      {med && !isShareable(med.category) && (
        <Card className="mt-4 p-6">
          <div className="flex gap-3">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-slate-100 dark:bg-night-3"><Lock size={20} /></span>
            <div>
              <p className="font-bold">{med.name} — {t(med.category === 'cold-chain' ? 'coldChain' : 'restricted')}</p>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{t('lockedText')}</p>
            </div>
          </div>
        </Card>
      )}

      {med && isShareable(med.category) && (
        <>
          <div className="mt-5 flex flex-wrap items-center gap-2 text-sm">
            <span className="font-bold">{matches.length} {t('storesHave')} {med.name}</span>
            <span className="text-slate-500">· {t('youHave')} {myQty}</span>
          </div>
          {matches.length === 0 && <Card className="mt-3"><Empty icon={<MapPin />} title={t('noMatch')} text={t('noMatchText')} /></Card>}
          <div className="mt-3 grid gap-3 md:grid-cols-2">
            {matches.map((m, i) => (
              <Card key={m.stock.id} className={cx('p-5', i === 0 && 'ring-2 ring-amber')}>
                <div className="flex items-start gap-3">
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-amber font-bold text-charcoal">{m.pharmacy.owner[0]}</span>
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-center gap-2 font-bold">
                      {ur ? m.pharmacy.nameUr : m.pharmacy.name}
                      {i === 0 && <Badge tone="amber"><Sparkles size={11} />{t('bestMatch')}</Badge>}
                    </p>
                    <p className="text-sm text-slate-500">{ur ? m.pharmacy.villageUr : m.pharmacy.village} · {m.km} km · <Star size={12} className="inline -mt-0.5 text-amber" /> {m.pharmacy.rating}</p>
                  </div>
                  <div className="text-end">
                    <p className="text-2xl font-extrabold tabular-nums">{available(m.stock)}</p>
                    <p className="text-xs text-slate-500">{t('available')}</p>
                  </div>
                </div>
                <div className="mt-4 flex items-center gap-3 text-sm">
                  <span className="w-24 shrink-0 text-slate-500">{t('matchScore')}</span>
                  <Meter pct={m.score} tone={m.score > 70 ? 'green' : 'amber'} />
                  <b className="tabular-nums">{m.score}</b>
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-1.5">
                  <ExpiryBadge iso={m.stock.expiry} />
                  {m.reasons.map((r) => <Badge key={r} tone={r === 'saves-expiry' ? 'amber' : 'green'}>{t(('r_' + r) as Key)}</Badge>)}
                </div>
                <Button className="mt-4 w-full" onClick={() => setPick(m)}>{t('requestTransfer')}</Button>
              </Card>
            ))}
          </div>
          <p className="mt-4 text-xs text-slate-500">{t('scoreExplain')}</p>
        </>
      )}
      {pick && <RequestModal stock={pick.stock} defaultQty={need} onClose={() => setPick(null)} />}
    </>
  );
}
