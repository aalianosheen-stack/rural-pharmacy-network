// Network Map: member stores as dots, completed transfers as lines, distance rings around my store.
import { useState } from 'react';
import { useApp } from '../store';
import { Badge, Card, PageHead, cx } from '../components/ui';
import { distanceKm } from '../lib/logic';

export default function MapPage() {
  const { data, me, t, ur, go } = useApp();
  const [hover, setHover] = useState<string | null>(null);
  const mine = data.pharmacies.find((p) => p.id === me)!;
  const S = 10; // px per km
  const W = 72 * S;
  const H = 78 * S;
  const links = new Map<string, number>();
  for (const r of data.requests) {
    if (r.status !== 'completed') continue;
    const k = [r.requesterId, r.supplierId].sort().join('|');
    links.set(k, (links.get(k) ?? 0) + 1);
  }
  const active = data.requests.filter((r) => (r.status === 'accepted' || r.status === 'ready') && (r.requesterId === me || r.supplierId === me));
  const motion = !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const others = data.pharmacies.filter((p) => p.id !== me).sort((a, b) => distanceKm(mine, a) - distanceKm(mine, b));

  return (
    <>
      <PageHead title={t('navMap')} sub={t('mapSub')} />
      <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
        <Card className="overflow-hidden p-2">
          <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={t('navMap')}>
            <defs>
              <linearGradient id="land" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="#e9dcb4" /><stop offset="1" stopColor="#d9c58e" />
              </linearGradient>
              <linearGradient id="landN" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="#14241d" /><stop offset="1" stopColor="#0f1d17" />
              </linearGradient>
              <linearGradient id="river" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#5fb3cf" /><stop offset="1" stopColor="#3d8fb0" />
              </linearGradient>
              <pattern id="crop" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
                <rect width="14" height="14" fill="#9cbf6a" /><line x1="0" y1="0" x2="0" y2="14" stroke="#7fa653" strokeWidth="5" />
              </pattern>
              <pattern id="wheat" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(-20)">
                <rect width="12" height="12" fill="#e7c46a" /><line x1="0" y1="0" x2="0" y2="12" stroke="#d6aa45" strokeWidth="4" />
              </pattern>
            </defs>
            <rect width={W} height={H} className="fill-[url(#land)] dark:fill-[url(#landN)]" />
            {/* fields: a patchwork of crops, like the plains around Rajanpur */}
            <g className="opacity-80 dark:opacity-25">
              {[[40, 120, 140, 90, 'crop'], [210, 60, 120, 110, 'wheat'], [80, 430, 160, 120, 'wheat'], [300, 520, 150, 100, 'crop'], [120, 620, 130, 110, 'crop'], [360, 210, 110, 90, 'crop'], [20, 300, 110, 90, 'wheat'], [460, 640, 110, 90, 'wheat']].map(([x, y, w, h, f], i) => (
                <rect key={i} x={x as number} y={y as number} width={w as number} height={h as number} rx="14" fill={`url(#${f})`} transform={`rotate(${(i % 3) * 4 - 4} ${x} ${y})`} />
              ))}
            </g>
            {[[70, 260], [180, 340], [420, 120], [260, 450], [600, 300], [150, 720], [380, 700], [500, 420]].map(([x, y], i) => (
              <g key={i} className="opacity-90 dark:opacity-40">
                <ellipse cx={x} cy={y + 14} rx="16" ry="5" fill="#000" opacity=".15" />
                <circle cx={x} cy={y} r="14" fill="#3d7d3c" /><circle cx={x - 6} cy={y + 4} r="9" fill="#4f9a47" />
              </g>
            ))}
            {/* the Indus river */}
            <path d={`M ${W * 0.8} -10 C ${W * 0.7} ${H * 0.3}, ${W * 0.97} ${H * 0.55}, ${W * 0.84} ${H + 10}`} fill="none" stroke="url(#river)" strokeOpacity=".75" strokeWidth="34" strokeLinecap="round" />
            <path d={`M ${W * 0.8} -10 C ${W * 0.7} ${H * 0.3}, ${W * 0.97} ${H * 0.55}, ${W * 0.84} ${H + 10}`} fill="none" stroke="#fff" strokeOpacity=".35" strokeWidth="2" strokeDasharray="10 16" className="animate-dash" />
            <text x={W * 0.87} y={H * 0.16} className="fill-sky-800 dark:fill-sky-300" fontSize="22" fontStyle="italic" opacity=".8">Indus</text>
            {[10, 20, 30].map((km) => (
              <g key={km}>
                <circle cx={mine.x * S} cy={mine.y * S} r={km * S} fill="none" stroke="#F2A93B" strokeOpacity=".5" strokeDasharray="6 8" />
                <text x={mine.x * S + km * S * 0.71 + 4} y={mine.y * S - km * S * 0.71} fontSize="16" direction="ltr" className="fill-[#b06a00] dark:fill-amber">{km} km</text>
              </g>
            ))}
            {[...links.entries()].map(([k, n]) => {
              const [a, b] = k.split('|').map((id) => data.pharmacies.find((p) => p.id === id)!);
              const on = hover && (a.id === hover || b.id === hover);
              return <line key={k} x1={a.x * S} y1={a.y * S} x2={b.x * S} y2={b.y * S} stroke="#0F5132" className="dark:stroke-brand-100" strokeOpacity={on ? 0.9 : 0.35} strokeWidth={2 + n * 1.6} strokeLinecap="round" />;
            })}
            {active.map((r) => {
              const a = data.pharmacies.find((p) => p.id === r.supplierId)!;
              const b = data.pharmacies.find((p) => p.id === r.requesterId)!;
              const d = `M${a.x * S} ${a.y * S} L${b.x * S} ${b.y * S}`;
              return (
                <g key={r.id}>
                  <path d={d} stroke="#F2A93B" strokeWidth="5" strokeDasharray="10 10" strokeLinecap="round" className="animate-dash" fill="none" />
                  {motion && (
                    <g>
                      <circle r="13" fill="#F2A93B" stroke="#FFF6E5" strokeWidth="3" />
                      <path d="M-6 3 a3 3 0 1 0 0.1 0 M6 3 a3 3 0 1 0 0.1 0 M-6 3 L-1 -4 H4 L6 3" stroke="#1F2A2E" strokeWidth="1.8" fill="none" />
                      <animateMotion dur={r.status === 'ready' ? '4s' : '7s'} repeatCount="indefinite" path={d} />
                    </g>
                  )}
                </g>
              );
            })}
            {data.pharmacies.map((p) => {
              const isMe = p.id === me;
              return (
                <g key={p.id} onMouseEnter={() => setHover(p.id)} onMouseLeave={() => setHover(null)} className="cursor-default">
                  {isMe && motion && <circle cx={p.x * S} cy={p.y * S} r="20" fill="none" stroke="#F2A93B" strokeWidth="4" className="pulse-ring" />}
                  <circle cx={p.x * S} cy={p.y * S} r={isMe ? 26 : 20} fill={isMe ? '#F2A93B' : p.active ? '#0F5132' : '#94a3b8'} stroke="#FFF6E5" strokeWidth="4" />
                  <path d={`M${p.x * S - 8} ${p.y * S}h16M${p.x * S} ${p.y * S - 8}v16`} stroke={isMe ? '#1F2A2E' : '#FFF6E5'} strokeWidth="4" strokeLinecap="round" />
                  <text x={p.x * S} y={p.y * S + (isMe ? 50 : 44)} textAnchor="middle" fontSize="19" fontWeight="700" className="fill-charcoal stroke-cream dark:fill-cream dark:stroke-night" strokeWidth="5" paintOrder="stroke">{ur ? p.villageUr : p.village}</text>
                </g>
              );
            })}
          </svg>
          <div className="flex flex-wrap gap-3 px-3 pb-2 text-xs text-slate-500">
            <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded-full bg-amber" />{t('you')}</span>
            <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded-full bg-brand" />{t('member')}</span>
            <span className="flex items-center gap-1.5"><span className="h-1 w-5 rounded bg-brand/50" />{t('transferLink')}</span>
            <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded-full border-2 border-cream bg-amber" />{t('onTheWay')} ({active.length})</span>
          </div>
        </Card>
        <Card className="p-4">
          <h2 className="mb-2 font-bold">{t('nearest')}</h2>
          <ul className="space-y-1">
            {others.map((p) => {
              const n = links.get([p.id, me!].sort().join('|')) ?? 0;
              return (
                <li key={p.id}>
                  <button onMouseEnter={() => setHover(p.id)} onMouseLeave={() => setHover(null)} onFocus={() => setHover(p.id)} onClick={() => go('members')} className={cx('flex w-full items-center gap-3 rounded-xl p-2.5 text-start', hover === p.id ? 'bg-brand-50 dark:bg-night-3' : '')}>
                    <span className="grid h-10 w-12 shrink-0 place-items-center rounded-lg bg-brand-50 text-sm font-extrabold tabular-nums text-brand dark:bg-night-3 dark:text-cream">{distanceKm(mine, p)}<span className="text-[10px] font-semibold">km</span></span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold">{ur ? p.nameUr : p.name}</span>
                      <span className="text-xs text-slate-500">{ur ? p.villageUr : p.village}</span>
                    </span>
                    {n > 0 && <Badge>{n} {t('withYou')}</Badge>}
                  </button>
                </li>
              );
            })}
          </ul>
          <p className="mt-3 text-xs text-slate-500">{t('mapNote')}</p>
        </Card>
      </div>
    </>
  );
}
