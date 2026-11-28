// Small "wow" pieces: QR codes, count-up numbers, health ring, sparkline, confetti.
import { useEffect, useMemo, useRef, useState } from 'react';
import qrcode from 'qrcode-generator';

/** QR code drawn as SVG rectangles (no HTML injection). */
export function QR({ text, size = 132, label }: { text: string; size?: number; label: string }) {
  const { n, d } = useMemo(() => {
    const q = qrcode(0, 'M');
    q.addData(text);
    q.make();
    const count = q.getModuleCount();
    let path = '';
    for (let r = 0; r < count; r++) for (let c = 0; c < count; c++) if (q.isDark(r, c)) path += `M${c} ${r}h1v1h-1z`;
    return { n: count, d: path };
  }, [text]);
  return (
    <svg width={size} height={size} viewBox={`-2 -2 ${n + 4} ${n + 4}`} role="img" aria-label={label} className="rounded-lg bg-white" shapeRendering="crispEdges">
      <rect x="-2" y="-2" width={n + 4} height={n + 4} fill="#fff" />
      <path d={d} fill="#0F5132" />
    </svg>
  );
}

/** Number that rolls up to its value. Respects reduced motion. */
export function CountUp({ value, format = (v: number) => String(Math.round(v)) }: { value: number; format?: (v: number) => string }) {
  const [v, setV] = useState(value);
  const from = useRef(0);
  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return setV(value);
    const start = performance.now();
    const a = from.current;
    let raf = 0;
    const tick = (t: number) => {
      const k = Math.min(1, (t - start) / 900);
      const e = 1 - (1 - k) ** 3;
      setV(a + (value - a) * e);
      if (k < 1) raf = requestAnimationFrame(tick);
      else from.current = value;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value]);
  return <span className="tabular-nums">{format(v)}</span>;
}

/** Ring gauge 0–100. */
export function Ring({ pct, size = 120, label, sub }: { pct: number; size?: number; label: string; sub: string }) {
  const r = 46;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative grid place-items-center" style={{ width: size, height: size }}>
      <svg viewBox="0 0 120 120" width={size} height={size} className="-rotate-90" aria-hidden>
        <circle cx="60" cy="60" r={r} fill="none" stroke="currentColor" strokeOpacity=".12" strokeWidth="12" />
        <circle cx="60" cy="60" r={r} fill="none" stroke="#F2A93B" strokeWidth="12" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - Math.min(100, pct) / 100)} style={{ transition: 'stroke-dashoffset 1.1s ease-out' }} />
      </svg>
      <div className="absolute text-center leading-tight">
        <p className="text-2xl font-extrabold">{label}</p>
        <p className="mx-auto max-w-[80px] text-[10px] leading-tight opacity-80">{sub}</p>
      </div>
    </div>
  );
}

export function Sparkline({ values, className }: { values: number[]; className?: string }) {
  const max = Math.max(1, ...values);
  const pts = values.map((v, i) => `${(i / Math.max(1, values.length - 1)) * 100},${30 - (v / max) * 26 - 2}`).join(' ');
  return (
    <svg viewBox="0 0 100 30" preserveAspectRatio="none" className={className} aria-hidden>
      <polyline points={`0,30 ${pts} 100,30`} fill="currentColor" opacity=".15" />
      <polyline points={pts} fill="none" stroke="currentColor" strokeWidth="2" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
    </svg>
  );
}

/** Short celebration burst (skipped for reduced motion). */
export function Confetti({ burst }: { burst: number }) {
  const [on, setOn] = useState(false);
  useEffect(() => {
    if (!burst || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    setOn(true);
    const t = setTimeout(() => setOn(false), 2600);
    return () => clearTimeout(t);
  }, [burst]);
  if (!on) return null;
  const colors = ['#F2A93B', '#0F5132', '#FFF6E5', '#14663F', '#ffd27a'];
  return (
    <div className="pointer-events-none fixed inset-0 z-[70] overflow-hidden" aria-hidden>
      {Array.from({ length: 70 }, (_, i) => (
        <span
          key={`${burst}-${i}`}
          className="absolute top-0 block rounded-sm"
          style={{
            left: `${(i * 37) % 100}%`,
            width: 6 + (i % 4) * 2,
            height: 10 + (i % 3) * 3,
            background: colors[i % colors.length],
            ['--dx' as string]: `${((i % 9) - 4) * 18}px`,
            animation: `confetti ${1.6 + (i % 5) * 0.2}s cubic-bezier(.2,.6,.4,1) ${(i % 10) * 0.04}s forwards`,
          }}
        />
      ))}
    </div>
  );
}
