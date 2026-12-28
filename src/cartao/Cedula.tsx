/** Nota desenhada, na cor da cédula de verdade. É ilustração: sem texto oficial nem número de série. */
const L = 284;
const A = 130;

const caminho = (n: number, f: (i: number) => [number, number]) =>
  Array.from({ length: n + 1 }, (_, i) => {
    const [x, y] = f(i);
    return `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`;
  }).join('');

/** Rosácea de linha fina, como as impressas nas notas. */
const rosacea = (cx: number, cy: number, r: number, petalas: number) =>
  [1, 0.74, 0.48]
    .map((k) =>
      [0, 0.5]
        .map((fase) =>
          caminho(160, (i) => {
            const t = (i / 160) * 2 * Math.PI;
            const d = r * k * (0.84 + 0.16 * Math.cos(petalas * t + fase * 2 * Math.PI));
            return [cx + d * Math.cos(t), cy + d * Math.sin(t)];
          }),
        )
        .join(''),
    )
    .join('');

const ONDAS = Array.from({ length: 13 }, (_, k) =>
  caminho(48, (i) => [(i / 48) * L, 5 + k * 10 + 6 * Math.sin((i / 48) * 4 * Math.PI + k * 0.55)]),
).join('');
const ROSA_MEIO = rosacea(128, 65, 46, 12);
const ROSA_CANTO = rosacea(262, 22, 17, 8);

const ROSTO =
  'M184 34C181 40 180 45 180 49C179 54 174 60 172 64C172 67 176 67 177 68C176 71 174 72 175 74C177 75 177 76 175 78C175 80 178 81 177 84C176 90 181 93 188 92C194 91 197 90 199 91C201 99 199 107 190 112C178 117 169 121 165 130H250C248 119 238 113 230 109C223 105 222 98 223 90C232 84 236 72 234 58C232 38 219 24 203 24C194 24 187 28 184 34Z';
const CABELO =
  'M184 35C187 25 196 19 208 20C226 21 239 36 240 56C246 58 249 66 246 74C243 82 235 85 229 82C226 90 222 96 219 97C214 92 213 85 214 78C208 78 205 72 206 66C200 62 196 56 197 48C192 46 187 42 184 35Z';
const FIOS =
  'M190 33C204 30 222 40 226 62M196 27C214 26 232 42 233 66M197 42C210 42 219 54 219 76M207 60C214 62 218 72 219 88M233 64C240 64 242 72 236 78M229 60C222 70 224 78 230 81';
const LOUROS = [
  [186, 31, -62],
  [191, 24, -38],
  [199, 18, -18],
  [208, 16, 4],
  [217, 18, 24],
  [225, 23, 42],
  [232, 31, 58],
] as const;

export function Cedula({ valor }: { valor: number }) {
  return (
    <svg className="cedula-arte" viewBox={`0 0 ${L} ${A}`} aria-hidden="true">
      <defs>
        <linearGradient id={`papel-${valor}`}>
          <stop className="papel-1" offset="0" />
          <stop className="papel-2" offset="0.42" />
          <stop className="papel-1" offset="1" />
        </linearGradient>
        <pattern id={`traco-${valor}`} width="3" height="2.2" patternUnits="userSpaceOnUse" patternTransform="rotate(-18)">
          <path className="tinta-linha" d="M0 1.1H3" strokeWidth="0.75" />
        </pattern>
        <linearGradient id={`fita-${valor}`} x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.85" />
          <stop className="papel-2" offset="0.3" />
          <stop offset="0.5" stopColor="#cfd9dc" />
          <stop className="papel-2" offset="0.72" />
          <stop offset="1" stopColor="#fff" stopOpacity="0.85" />
        </linearGradient>
      </defs>
      <rect width={L} height={A} fill={`url(#papel-${valor})`} />
      <path className="tinta-linha" d={ONDAS} strokeWidth="0.6" opacity="0.38" />
      <path className="tinta-linha" d={ROSA_MEIO} strokeWidth="0.6" opacity="0.6" />
      <path className="tinta-linha" d={ROSA_CANTO} strokeWidth="0.55" opacity="0.65" />

      <path className="papel" d={ROSTO} />
      <path d={ROSTO} fill={`url(#traco-${valor})`} opacity="0.62" />
      <path className="tinta-linha" d={ROSTO} strokeWidth="1.3" />
      <path className="tinta" d={CABELO} opacity="0.82" />
      <path className="papel-linha" d={FIOS} strokeWidth="1.1" opacity="0.75" />
      <path className="tinta-linha" d="M181 47C184 45 188 45 191 47M182 53C185 50 189 51 191 54C188 55 185 55 182 53M176 74C179 74 182 74 184 73" strokeWidth="1.4" />
      {LOUROS.map(([x, y, g]) => (
        <path key={x} className="tinta" d="M-7 0C-3 -5 4 -5 8 0C4 4 -3 4 -7 0Z" transform={`translate(${x} ${y}) rotate(${g})`} stroke="#fff" strokeOpacity="0.55" strokeWidth="0.7" />
      ))}

      <rect x="104" width="15" height={A} fill={`url(#fita-${valor})`} opacity="0.9" />
      <path className="tinta-linha" d="M104 0V130M119 0V130" strokeWidth="0.5" opacity="0.5" />

      <text className="tinta" x="14" y="55" fontSize="50">
        {valor}
      </text>
      <text className="tinta cedula-reais" x="16" y="72" fontSize="13">
        REAIS
      </text>
      <path className="tinta-linha" d="M16 108H30M16 113H30M16 118H30M36 108H50M36 113H50M36 118H50" strokeWidth="2" opacity="0.7" />
      <text className="tinta" x="272" y="119" fontSize="24" textAnchor="end" stroke="#fff" strokeOpacity="0.6" strokeWidth="3" paintOrder="stroke">
        {valor}
      </text>
      <rect className="tinta-linha" x="4" y="4" width={L - 8} height={A - 8} rx="3" strokeWidth="0.8" opacity="0.55" />
    </svg>
  );
}
