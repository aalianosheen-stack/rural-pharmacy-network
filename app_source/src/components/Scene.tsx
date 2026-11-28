// Hand-drawn (SVG) golden-hour village: pharmacies on a Punjab plain, joined by amber network lines.
// At night (dark mode) the same village under a moon, with lit windows.
import { useMemo } from 'react';

const reduced = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

interface Props {
  night?: boolean;
  className?: string;
  /** 'hero' = tall scene (sign-in); 'banner' = short strip (Home) */
  variant?: 'hero' | 'banner';
}

export default function VillageScene({ night = false, className, variant = 'hero' }: Props) {
  const H = variant === 'hero' ? 420 : 260;
  const W = 900;
  const ground = H * 0.62;
  const moving = !reduced();
  const id = useMemo(() => Math.random().toString(36).slice(2, 7), []);
  // pharmacy buildings: x position, width, height, board colour
  const shops =
    variant === 'banner'
      ? [
          { x: 430, w: 96, h: 64 },
          { x: 560, w: 110, h: 76 },
          { x: 700, w: 92, h: 60 },
          { x: 812, w: 80, h: 68 },
        ]
      : [
          { x: 90, w: 120, h: 78 },
          { x: 300, w: 140, h: 92 },
          { x: 520, w: 118, h: 74 },
          { x: 720, w: 130, h: 86 },
        ];
  const roof = (s: (typeof shops)[number]) => ({ x: s.x + s.w / 2, y: ground - s.h - 26 });
  const arcs = shops.slice(0, -1).map((s, i) => {
    const a = roof(s);
    const b = roof(shops[i + 1]);
    const mx = (a.x + b.x) / 2;
    return `M${a.x} ${a.y} Q${mx} ${Math.min(a.y, b.y) - 70} ${b.x} ${b.y}`;
  });
  const sky = night ? ['#0b1a2b', '#173149', '#2a3d4c'] : ['#f7c76b', '#f6a85a', '#fbe3b4'];

  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMax slice" className={className} role="img" aria-label="Village pharmacies connected by the network">
      <defs>
        <linearGradient id={`sky${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={sky[0]} />
          <stop offset=".55" stopColor={sky[1]} />
          <stop offset="1" stopColor={sky[2]} />
        </linearGradient>
        <radialGradient id={`sun${id}`}>
          <stop offset="0" stopColor={night ? '#fff8e6' : '#fff4d6'} />
          <stop offset=".35" stopColor={night ? '#f3e6c4' : '#ffd27a'} stopOpacity=".95" />
          <stop offset="1" stopColor={night ? '#f3e6c4' : '#ffb347'} stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`field${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={night ? '#1d3a2b' : '#7fa653'} />
          <stop offset="1" stopColor={night ? '#0f2419' : '#4f7d3a'} />
        </linearGradient>
        <linearGradient id={`wall${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={night ? '#c9b99b' : '#fff1d8'} />
          <stop offset="1" stopColor={night ? '#9b8b70' : '#ecd3a8'} />
        </linearGradient>
      </defs>

      <rect width={W} height={H} fill={`url(#sky${id})`} />
      {night &&
        Array.from({ length: 40 }, (_, i) => (
          <circle key={i} cx={(i * 137) % W} cy={((i * 53) % (ground * 0.6)) + 8} r={i % 5 === 0 ? 1.6 : 0.9} fill="#fff6e5" opacity={0.35 + ((i * 7) % 10) / 20} />
        ))}
      {/* sun / moon */}
      <circle cx={variant === 'hero' ? W * 0.78 : W * 0.6} cy={ground * 0.42} r={variant === 'hero' ? 120 : 80} fill={`url(#sun${id})`} className={moving ? 'animate-glow' : ''} />
      <circle cx={variant === 'hero' ? W * 0.78 : W * 0.6} cy={ground * 0.42} r={variant === 'hero' ? 34 : 24} fill={night ? '#fbf1d6' : '#fff3cf'} />
      {/* birds */}
      {!night && (
        <g stroke="#7a4a00" strokeWidth="2" fill="none" strokeLinecap="round" opacity=".55">
          <path d={`M${W * 0.3} ${ground * 0.3} q8 -8 16 0 q8 -8 16 0`} />
          <path d={`M${W * 0.36} ${ground * 0.22} q6 -6 12 0 q6 -6 12 0`} />
        </g>
      )}
      {/* far hills (Sulaiman range) */}
      <path d={`M0 ${ground - 40} C 120 ${ground - 110}, 240 ${ground - 60}, 360 ${ground - 95} S 600 ${ground - 50}, 720 ${ground - 100} S 860 ${ground - 70}, ${W} ${ground - 85} V ${ground} H0Z`} fill={night ? '#22384a' : '#d98e55'} opacity=".55" />
      <path d={`M0 ${ground - 18} C 160 ${ground - 60}, 300 ${ground - 20}, 450 ${ground - 45} S 700 ${ground - 10}, ${W} ${ground - 40} V ${ground} H0Z`} fill={night ? '#1a2f27' : '#b9733f'} opacity=".55" />
      {/* fields */}
      <rect y={ground} width={W} height={H - ground} fill={`url(#field${id})`} />
      {Array.from({ length: 7 }, (_, i) => (
        <path key={i} d={`M${-50 + i * 150} ${H} L${W / 2 + (i - 3) * 40} ${ground}`} stroke={night ? '#0b1d14' : '#3f6a2d'} strokeOpacity=".35" strokeWidth="2" />
      ))}
      {/* palms / trees */}
      {[40, 250, 470, 670, 870].map((x, i) => (
        <g key={x} transform={`translate(${x} ${ground})`} opacity=".9">
          <rect x="-3" y={-48 - (i % 2) * 10} width="6" height={50 + (i % 2) * 10} rx="3" fill={night ? '#2b2015' : '#6b4a2b'} />
          <ellipse cx="0" cy={-54 - (i % 2) * 10} rx="22" ry="16" fill={night ? '#16301f' : '#2f6b34'} />
          <ellipse cx="-10" cy={-46 - (i % 2) * 10} rx="14" ry="10" fill={night ? '#1b3a26' : '#3d7d3c'} />
        </g>
      ))}

      {/* network lines between rooftops */}
      {arcs.map((d, i) => (
        <path key={i} d={d} fill="none" stroke="#F2A93B" strokeWidth="3" strokeDasharray="7 8" strokeLinecap="round" className={moving ? 'animate-dash' : ''} opacity=".95" />
      ))}
      {moving && (
        <circle r="6" fill="#FFF6E5" stroke="#F2A93B" strokeWidth="3">
          <animateMotion dur="5s" repeatCount="indefinite" path={arcs[1]} rotate="auto" />
        </circle>
      )}

      {/* pharmacies */}
      {shops.map((s) => {
        const top = ground - s.h;
        const r = roof(s);
        return (
          <g key={s.x}>
            <ellipse cx={s.x + s.w / 2} cy={ground + 6} rx={s.w * 0.62} ry="7" fill="#000" opacity=".18" />
            <rect x={s.x} y={top} width={s.w} height={s.h} rx="4" fill={`url(#wall${id})`} />
            <rect x={s.x - 6} y={top - 8} width={s.w + 12} height="10" rx="3" fill={night ? '#5b4a36' : '#a8784a'} />
            {/* green PHARMACY board with cross */}
            <rect x={s.x + 10} y={top + 10} width={s.w - 20} height="22" rx="4" fill="#0F5132" />
            <path d={`M${s.x + 24} ${top + 21}h10M${s.x + 29} ${top + 16}v10`} stroke="#FFF6E5" strokeWidth="3.2" strokeLinecap="round" />
            <rect x={s.x + 42} y={top + 18} width={s.w - 64} height="4" rx="2" fill="#FFF6E5" opacity=".85" />
            {/* shutter door + window */}
            <rect x={s.x + s.w / 2 - 18} y={ground - 40} width="36" height="40" rx="2" fill={night ? '#f6c25b' : '#2c4b5a'} opacity={night ? 0.9 : 0.85} />
            <rect x={s.x + 12} y={ground - 36} width="22" height="18" rx="2" fill={night ? '#ffd982' : '#9cc6d6'} />
            <rect x={s.x + s.w - 34} y={ground - 36} width="22" height="18" rx="2" fill={night ? '#ffd982' : '#9cc6d6'} />
            {/* rooftop node */}
            <line x1={r.x} y1={top - 8} x2={r.x} y2={r.y + 9} stroke={night ? '#5b4a36' : '#8a5a2b'} strokeWidth="3" />
            <circle cx={r.x} cy={r.y} r="11" fill="#0F5132" stroke="#F2A93B" strokeWidth="3" />
            <path d={`M${r.x - 5} ${r.y}h10M${r.x} ${r.y - 5}v10`} stroke="#FFF6E5" strokeWidth="2.6" strokeLinecap="round" />
          </g>
        );
      })}
    </svg>
  );
}
