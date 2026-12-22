import { useId } from 'react';

// Original vector art. Everything is drawn from a few shapes and a seed, so no image files are needed.

/** One palm frond: a drooping spine with leaflets hanging from it. */
function frond(angle, length) {
  const rad = (angle * Math.PI) / 180;
  const tip = [Math.cos(rad) * length, Math.sin(rad) * length + length * 0.45];
  const bend = [Math.cos(rad) * length * 0.55, Math.sin(rad) * length * 0.75 - length * 0.12];
  const spine = Array.from({ length: 15 }, (_, i) => {
    const t = i / 14;
    return [0, 1].map((k) => 2 * (1 - t) * t * bend[k] + t * t * tip[k]);
  });
  const lean = Math.sign(Math.cos(rad)) || 1;
  const teeth = spine.flatMap(([x, y], i) => {
    const reach = length * 0.3 * Math.sin(Math.PI * Math.min(1, i / 14 + 0.12));
    return [[x + lean * reach * 0.5, y + reach], [x + lean * 1.5, y + 2]];
  });
  return `M0 0L${spine.join('L')}L${teeth.reverse().join('L')}Z`;
}
const FRONDS = [-172, -145, -112, -64, -34, -6, 18, 162].map((angle) => frond(angle, 60)).join('');

function Palm({ x, y, scale = 1, height = 90, lean = 10 }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <path d={`M-3 0Q${lean * 0.1} ${-height * 0.6} ${lean - 2} ${-height}h4Q${lean * 0.3 + 4} ${-height * 0.5} 5 0Z`} />
      <path d={FRONDS} transform={`translate(${lean} ${-height})`} />
    </g>
  );
}

/** Dark palm silhouettes behind the purple screens. */
export function Palms() {
  return (
    <svg className="palms" viewBox="0 0 400 300" preserveAspectRatio="xMaxYMax meet" aria-hidden="true">
      <Palm x={300} y={310} scale={1.9} height={95} lean={-8} />
      <Palm x={385} y={310} scale={1.5} height={90} lean={8} />
      <Palm x={215} y={310} scale={1.1} height={80} lean={6} />
    </svg>
  );
}

function Lotus({ x, y, scale }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <circle cy="-61" r="7.500" />
      <circle cy="-70" r="3.500" />
      <path d="M-3-56h6l1 5c7 1 11 3 12 8l9 24 3 5-3 2-6-4-9-17-1 21c12 1 24 4 24 9 0 4-8 5-16 4L0-3l-17 4c-8 1-16 0-16-4 0-5 12-8 24-9l-1-21-9 17-6 4-3-2 3-5 9-24c1-5 5-7 12-8Z" />
    </g>
  );
}

const SKIES = [
  { top: '#3a2a6b', mid: '#d4508c', low: '#ffb26b', sun: '#ffe2a8', sea: '#7a3f86', far: '#53306d', near: '#22163a' },
  { top: '#1f6fb0', mid: '#5cc4d8', low: '#ffe3b0', sun: '#fff6d8', sea: '#1c93a8', far: '#2c6f86', near: '#12394d' },
  { top: '#5a2a68', mid: '#f0705c', low: '#ffd07a', sun: '#fff0b8', sea: '#a8496b', far: '#73335f', near: '#2c1535' },
  { top: '#141a44', mid: '#4a3a8c', low: '#d765a8', sun: '#ffd9ec', sea: '#2f2a6b', far: '#2a2358', near: '#100e28' },
];

function Reflection({ x, y, color }) {
  return [0, 1, 2, 3, 4].map((i) => (
    <rect key={i} x={x - 26 + i * 4} y={y + 4 + i * 7} width={52 - i * 8} height="2" rx="1" fill={color} opacity={0.8 - i * 0.13} />
  ));
}

const SUBJECTS = {
  story: ({ sky, flip }) => (
    <>
      <path d="M0 146Q90 128 180 142T320 138V180H0Z" fill={sky.near} />
      <g fill={sky.near}>
        <Palm x={flip ? 278 : 40} y={150} scale={1.05} height={100} lean={flip ? -14 : 14} />
        <Palm x={flip ? 312 : 8} y={156} scale={0.8} height={90} lean={flip ? -8 : 10} />
        <Lotus x={160} y={146} scale={0.95} />
      </g>
      <path d="M112 146h96l6 5H106Z" fill={sky.mid} />
    </>
  ),
  robberies: ({ sky, seed }) => (
    <>
      {Array.from({ length: 13 }, (_, i) => {
        const height = 36 + ((i * 47 + seed * 31) % 74);
        return (
          <g key={i}>
            <rect x={i * 26 - 6} y={152 - height} width="23" height={height + 30} fill={i % 2 ? sky.near : sky.far} />
            {Array.from({ length: Math.floor(height / 12) }, (_, k) => ((i + k + seed) % 3 ? (
              <rect key={k} x={i * 26 - 1 + ((k + i) % 2) * 8} y={158 - height + k * 12} width="5" height="4" fill={sky.low} opacity=".85" />
            ) : null))}
          </g>
        );
      })}
      <path d="M0 150h320v30H0Z" fill={sky.near} />
      {[0, 1, 2].map((i) => (
        <g key={i} transform={`translate(${104 + i * 5} ${158 - i * 10})`}>
          <rect width="104" height="12" rx="1.500" fill="#8fc49a" /><rect y="8" width="104" height="4" fill="#5c9270" /><rect x="42" width="18" height="12" fill="#f3e3b3" />
        </g>
      ))}
    </>
  ),
  activities: ({ sky, flip }) => (
    <>
      <path d="M0 150h320v30H0Z" fill={sky.near} />
      <g fill={sky.near}><Palm x={flip ? 30 : 292} y={154} scale={1} height={96} lean={flip ? 12 : -12} /></g>
      <g transform={flip ? 'translate(320 0) scale(-1 1)' : undefined}>
        <path d="M70 152V62h6v90Z" fill={sky.near} />
        <path d="M52 34h62v42H52Z" fill="#f4eef6" stroke={sky.near} strokeWidth="3" /><path d="M72 50h22v18H72Z" fill="none" stroke="#e0567a" strokeWidth="3" />
        <path d="M92 74h34" stroke="#ff7b3d" strokeWidth="4" /><path d="m94 76 6 24h18l6-24M101 76l5 24m10-24-5 24M96 86h26" fill="none" stroke="#fff" strokeWidth="1.400" />
      </g>
      <g transform={`translate(${flip ? 130 : 190} 62) rotate(24)`}>
        <circle r="17" fill="#e8743b" /><path d="M-17 0h34M0-17v34M-12-12q9 12 0 24M12-12q-9 12 0 24" fill="none" stroke="#3a1a22" strokeWidth="1.800" />
      </g>
    </>
  ),
  exploration: ({ sky, flip }) => (
    <g transform={flip ? 'translate(320 0) scale(-1 1)' : undefined}>
      <path d="M0 122 48 92l40 22 52-40 60 48Z" fill={sky.far} />
      <path d="M232 60 0 26v44Z" fill={sky.sun} opacity=".45" />
      <path d="M180 156q36-26 78-22t62 20v26H160Z" fill={sky.near} />
      <path d="m224 136 5-66h18l5 66Z" fill="#f4eef6" /><path d="m225.500 116 1.500-17h22l1.500 17Zm3-34 .800-12h17.400l.8 12Z" fill="#e0567a" />
      <path d="M226 70h24v-4h-24Zm4-4h16V54h-16Zm-2-12h20l-10-10Z" fill={sky.near} /><path d="M233 57h10v7h-10Z" fill="#fff3c4" />
    </g>
  ),
};

/** A postcard for a mission. The seed picks its light and layout. */
export function Scene({ category, seed }) {
  const id = useId();
  const sky = SKIES[seed % SKIES.length];
  const flip = Math.floor(seed / SKIES.length + seed) % 2 === 1;
  const sunX = category === 'story' ? 160 : 70 + ((seed * 61) % 180);
  const Subject = SUBJECTS[category];
  return (
    <svg className="scene" viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <linearGradient id={id} x2="0" y2="1"><stop stopColor={sky.top} /><stop offset=".45" stopColor={sky.mid} /><stop offset=".7" stopColor={sky.low} /></linearGradient>
      <rect width="320" height="180" fill={`url(#${id})`} />
      <circle cx={sunX} cy="100" r="38" fill={sky.sun} />
      <path d="M20 44h70q-8-9-20-7-12-10-24 0-18-3-26 7Zm190-14h84q-8-9-22-7-14-9-26 1-24-3-36 6Z" fill="#fff" opacity=".22" />
      <rect y="122" width="320" height="58" fill={sky.sea} />
      <Reflection x={sunX} y={122} color={sky.sun} />
      <Subject sky={sky} seed={seed} flip={flip} />
    </svg>
  );
}

const PORTRAITS = {
  stats: (id) => (
    <>
      <linearGradient id={id} x2="1" y2="1"><stop stopColor="#1d8f9e" /><stop offset="1" stopColor="#123050" /></linearGradient>
      <rect width="300" height="450" fill={`url(#${id})`} />
      <path d="M-20 470 330 210v260Z" fill="#0c2238" opacity=".7" />
      <g transform="translate(150 236) rotate(14)">
        <rect x="-17" y="-172" width="34" height="34" rx="5" fill="#c9ced8" /><rect x="-24" y="-186" width="48" height="20" rx="6" fill="#eef1f5" />
        <circle r="136" fill="#0a1524" opacity=".35" cx="14" cy="16" />
        <circle r="136" fill="#dfe4ec" /><path d="M-136 0a136 136 0 0 0 272 0 150 150 0 0 1-272 0Z" fill="#9aa4b5" /><circle r="114" fill="#fbf7ef" />
        <path d="M0 0V-92A92 92 0 0 1 80 46Z" fill="#ef6aa8" />
        {Array.from({ length: 60 }, (_, i) => <path key={i} d={`M0-108v${i % 5 ? 7 : 15}`} stroke="#222536" strokeWidth={i % 5 ? 1.500 : 4} transform={`rotate(${i * 6})`} />)}
        <path d="M-4 20 0-92l4 112Z" fill="#222536" transform="rotate(120)" /><circle r="9" fill="#222536" />
      </g>
    </>
  ),
  robberies: (id) => (
    <>
      <linearGradient id={id} x2="0" y2="1"><stop stopColor="#28304d" /><stop offset="1" stopColor="#0f1220" /></linearGradient>
      <rect width="300" height="450" fill={`url(#${id})`} />
      <path d="M0 0h300L90 450H0Z" fill="#4b5d92" opacity=".35" />
      {[[36, 330, -6], [128, 338, 5], [58, 272, 4], [120, 268, -8], [70, 210, -3], [96, 150, 7]].map(([x, y, turn]) => (
        <g key={y} transform={`translate(${x} ${y}) rotate(${turn})`}>
          <rect x="6" y="10" width="170" height="52" fill="#000" opacity=".35" />
          <path d="m0 0 26-24h150l-20 24Z" fill="#b9dcb6" /><path d="M156 0l20-24v28l-20 26Z" fill="#4f7d61" /><rect width="156" height="30" fill="#85b790" />
          {[7, 13, 19, 25].map((s) => <path key={s} d={`M0 ${s}h156`} stroke="#5f916f" />)}
          <path d="M62 0 88-24h28L92 0v30H62Z" fill="#f2dfa7" /><ellipse cx="50" cy="-12" rx="14" ry="6" fill="#7fae88" />
        </g>
      ))}
    </>
  ),
  activities: (id) => (
    <>
      <radialGradient id={id} cx=".35" cy=".3" r=".8"><stop stopColor="#ff9a52" /><stop offset=".6" stopColor="#d8592a" /><stop offset="1" stopColor="#7e2a1c" /></radialGradient>
      <rect width="300" height="450" fill="#8fd0df" /><path d="M0 250h300v200H0Z" fill="#d9c7a8" /><path d="M0 250 300 236v24H0Z" fill="#6aa27f" />
      <path d="M60 52h190v124H60Z" fill="#fbf5f0" /><path d="M60 52h190v124H60Z" fill="none" stroke="#e8744d" strokeWidth="9" /><path d="M118 104h74v56h-74Z" fill="none" stroke="#e8744d" strokeWidth="7" />
      <path d="M150 176h14v84h-14Z" fill="#55606e" /><path d="M112 186h86" stroke="#c43d2c" strokeWidth="8" />
      <ellipse cx="190" cy="446" rx="170" ry="26" fill="#5c4a3a" opacity=".5" />
      <g transform="translate(182 334) rotate(-18)">
        <circle r="142" fill={`url(#${id})`} /><path d="M-142 0h284M0-142v284M-104-97q74 97 0 194M104-97q-74 97 0 194" fill="none" stroke="#24120f" strokeWidth="7" />
      </g>
    </>
  ),
  exploration: (id) => (
    <>
      <linearGradient id={id} x2="1" y2="1"><stop stopColor="#f0d9a4" /><stop offset="1" stopColor="#b98a52" /></linearGradient>
      <rect width="300" height="450" fill={`url(#${id})`} />
      <path d="M-10 90Q70 30 150 80t170-20V-10H-10Z" fill="#74b7ac" /><path d="M-10 420q90-70 170-30t150-20v90H-10Z" fill="#74b7ac" />
      <path d="M-10 108Q70 48 150 98t170-20M-10 402q90-70 170-30t150-20" fill="none" stroke="#8b6138" strokeWidth="2" strokeDasharray="8 7" />
      <path d="M40 0v450M130 0v450M220 0v450M0 120h300M0 230h300M0 340h300" stroke="#8b6138" opacity=".3" />
      <circle cx="166" cy="246" r="122" fill="#3c2412" opacity=".4" />
      <g transform="translate(152 230)">
        <circle r="122" fill="#c99335" /><circle r="122" fill="none" stroke="#f5d68a" strokeWidth="6" /><circle r="100" fill="#fdf6e4" />
        {Array.from({ length: 24 }, (_, i) => <path key={i} d={`M0-94v${i % 6 ? 9 : 22}`} stroke="#3c2412" strokeWidth={i % 6 ? 2 : 6} transform={`rotate(${i * 15})`} />)}
        <g transform="rotate(38)"><path d="M0-78 15 0h-30Z" fill="#e0457f" /><path d="M0 78 15 0h-30Z" fill="#2b3350" /></g><circle r="9" fill="#c99335" />
      </g>
    </>
  ),
  story: (id) => (
    <>
      <linearGradient id={id} x2="0" y2="1"><stop stopColor="#35205f" /><stop offset=".4" stopColor="#c64587" /><stop offset=".72" stopColor="#ffb469" /></linearGradient>
      <rect width="300" height="450" fill={`url(#${id})`} />
      <circle cx="150" cy="250" r="96" fill="#ffe7a8" /><rect y="318" width="300" height="140" fill="#8a3f7f" />
      <Reflection x={150} y={320} color="#ffe7a8" />
      <path d="M0 372q80-24 160-8t140-10v110H0Z" fill="#21142f" />
      <g fill="#21142f"><Palm x={34} y={380} scale={2.300} height={118} lean={8} /><Palm x={284} y={390} scale={1.900} height={96} lean={-8} /><Lotus x={150} y={372} scale={2} /></g>
      <path d="M62 372h176l14 12H48Z" fill="#f18abf" />
    </>
  ),
};

/** Tall cover art for a Progress card. */
export function CardArt({ name }) {
  const id = useId();
  return <svg viewBox="0 0 300 450" preserveAspectRatio="xMidYMid slice" aria-hidden="true">{PORTRAITS[name](id)}</svg>;
}
