import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { fmtBRL } from '../lib/format';

/** Cor segue a série, nunca a posição no ranking. Ordem validada para daltonismo. */
export type Cor = 1 | 2 | 3 | 4;
export interface Serie {
  nome: string;
  cor: Cor;
  valores: number[];
}

const curto = new Intl.NumberFormat('pt-BR', { notation: 'compact', maximumFractionDigits: 1 });
const pct = (v: number, total: number) => (total > 0 ? Math.round((v / total) * 100) : 0);

/** Marcas redondas no eixo: 0, 500, 1.000... */
export function marcas(max: number) {
  if (max <= 0) return [0, 1];
  const bruto = max / 4;
  const base = 10 ** Math.floor(Math.log10(bruto));
  const passo = base * ([1, 2, 2.5, 5, 10].find((m) => m * base >= bruto) ?? 10);
  const l = [];
  for (let i = 0; i <= Math.ceil(max / passo - 1e-9); i++) l.push(i * passo);
  return l;
}

function useLargura() {
  const ref = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const o = new ResizeObserver(([e]) => e && setW(e.contentRect.width));
    o.observe(el);
    return () => o.disconnect();
  }, []);
  return { ref, w };
}

export function Legenda({ itens }: { itens: { nome: string; cor: Cor }[] }) {
  return (
    <p className="legenda">
      {itens.map((s) => (
        <span key={s.nome}>
          <i className={`serie${s.cor}`} /> {s.nome}
        </span>
      ))}
    </p>
  );
}

interface GraficoProps {
  tipo: 'colunas' | 'linhas';
  nome: string;
  rotulos: string[];
  series: Serie[];
  vazio?: string;
}
const M = { t: 12, r: 12, b: 28, l: 48 };

/** Colunas lado a lado ou linhas com área. Mouse, toque e setas do teclado mostram os valores. */
export function Grafico({ tipo, nome, rotulos, series, vazio = 'O gráfico aparece no primeiro lançamento.' }: GraficoProps) {
  const { ref, w } = useLargura();
  const [sel, setSel] = useState<number | null>(null);
  const n = rotulos.length;
  const ys = marcas(Math.max(0, ...series.flatMap((s) => s.valores)));
  const topo = ys.at(-1) ?? 1;
  const iw = Math.max(0, w - M.l - M.r);
  const A = w > 560 ? 390 : 250;
  const base = A - M.b;
  const y = (v: number) => base - (Math.max(0, v) / topo) * (base - M.t);
  const faixa = n ? iw / n : 0;
  const x = (i: number) => M.l + faixa * (i + 0.5);
  const larg = Math.min(24, (faixa * 0.6) / series.length);
  const pula = Math.max(1, Math.ceil((n * 58) / Math.max(iw, 1)));
  const at = sel !== null && sel < n ? sel : null;

  const tecla = (e: KeyboardEvent) => {
    if (!n || (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft')) return;
    e.preventDefault();
    setSel(Math.max(0, Math.min(n - 1, (at ?? (e.key === 'ArrowRight' ? -1 : n)) + (e.key === 'ArrowRight' ? 1 : -1))));
  };

  return (
    <figure className="grafico">
      <Legenda itens={series} />
      <div
        ref={ref}
        className="grafico-area"
        style={{ minHeight: A }}
        tabIndex={n ? 0 : undefined}
        role="group"
        aria-label={`${nome}. Use as setas para ver os valores.`}
        onKeyDown={tecla}
        onBlur={() => setSel(null)}
        onPointerLeave={() => setSel(null)}
        onPointerMove={(e) => {
          if (!faixa) return;
          const i = Math.floor((e.clientX - e.currentTarget.getBoundingClientRect().left - M.l) / faixa);
          setSel(i >= 0 && i < n ? i : null);
        }}
      >
        {w > 0 && (
          <svg width={w} height={A} aria-hidden="true">
            {ys.map((v) => (
              <g key={v}>
                <line className="grade" x1={M.l} x2={w - M.r} y1={y(v)} y2={y(v)} />
                {n > 0 && (
                  <text x={M.l - 8} y={y(v) + 4} textAnchor="end">
                    {curto.format(v)}
                  </text>
                )}
              </g>
            ))}
            {rotulos.map(
              (r, i) =>
                i % pula === 0 && (
                  <text key={r} x={x(i)} y={A - 8} textAnchor="middle">
                    {r}
                  </text>
                ),
            )}
            {tipo === 'colunas'
              ? series.map((s, k) =>
                  s.valores.map((v, i) => {
                    const h = base - y(v);
                    const r = Math.min(4, h);
                    const x0 = x(i) + (k - series.length / 2) * (larg + 2) + 1;
                    return (
                      <path
                        key={`${k}-${i}`}
                        className={`marca t${s.cor} sobe`}
                        opacity={at === null || at === i ? 1 : 0.45}
                        d={`M${x0} ${base}v${-(h - r)}q0 ${-r} ${r} ${-r}h${larg - 2 * r}q${r} 0 ${r} ${r}v${h - r}z`}
                      />
                    );
                  }),
                )
              : series.map((s) => {
                  const linha = s.valores.map((v, i) => `${i ? 'L' : 'M'}${x(i)} ${y(v)}`).join('');
                  return (
                    <g key={s.nome}>
                      {n > 1 && <path className={`t${s.cor} lavado`} d={`${linha}L${x(n - 1)} ${base}L${x(0)} ${base}z`} />}
                      <path className={`linha l${s.cor}`} d={linha} />
                    </g>
                  );
                })}
            {tipo === 'linhas' && at !== null && <line className="mira" x1={x(at)} x2={x(at)} y1={M.t} y2={base} />}
            {tipo === 'linhas' &&
              n > 0 &&
              series.map((s) => <circle key={s.nome} className={`t${s.cor} bolha`} cx={x(at ?? n - 1)} cy={y(s.valores[at ?? n - 1] ?? 0)} r={5} />)}
          </svg>
        )}
        {!n && <p className="grafico-vazio">{vazio}</p>}
        {at !== null && (
          <div className="dica" role="status" style={{ left: Math.min(Math.max(x(at), 95), w - 95) }}>
            <span>{rotulos[at]}</span>
            {series.map((s) => (
              <p key={s.nome}>
                <i className={`serie${s.cor}`} />
                <b>{fmtBRL(s.valores[at] ?? 0)}</b> {s.nome}
              </p>
            ))}
          </div>
        )}
      </div>
    </figure>
  );
}

export interface Fatia {
  nome: string;
  cor: Cor;
  valor: number;
}

/** Partes de um todo. Todo valor também está escrito na lista. */
export function Rosca({ titulo, fatias }: { titulo: string; fatias: Fatia[] }) {
  const [sel, setSel] = useState<string | null>(null);
  const total = fatias.reduce((s, f) => s + f.valor, 0);
  const visiveis = fatias.filter((f) => f.valor > 0);
  const r = 62;
  const volta = 2 * Math.PI * r;
  const vao = visiveis.length > 1 ? 2.5 : 0;
  let ja = 0;
  const foco = fatias.find((f) => f.nome === sel);
  return (
    <div className="rosca" onPointerLeave={() => setSel(null)}>
      <div className="rosca-anel">
        <svg viewBox="0 0 150 150" aria-hidden="true">
          <circle className="trilho" cx="75" cy="75" r={r} />
          {total > 0 &&
            visiveis.map((f) => {
              const t = (f.valor / total) * volta;
              const el = (
                <circle
                  key={f.nome}
                  className={`arco l${f.cor}`}
                  cx="75"
                  cy="75"
                  r={r}
                  strokeDasharray={`${Math.max(0.5, t - vao)} ${volta}`}
                  strokeDashoffset={-ja}
                  opacity={!sel || sel === f.nome ? 1 : 0.35}
                  onPointerEnter={() => setSel(f.nome)}
                />
              );
              ja += t;
              return el;
            })}
        </svg>
        <p>
          <small>{foco?.nome ?? titulo}</small>
          <b>{fmtBRL(foco?.valor ?? total)}</b>
        </p>
      </div>
      <ul>
        {fatias.map((f) => (
          <li key={f.nome} onPointerEnter={() => setSel(f.nome)}>
            <i className={`serie${f.cor}`} />
            <span>{f.nome}</span>
            <span className="num">{fmtBRL(f.valor)}</span>
            <b className="num">{pct(f.valor, total)}%</b>
          </li>
        ))}
      </ul>
    </div>
  );
}

export interface LinhaBarras {
  id: string;
  nome: ReactNode;
  partes: Fatia[];
}

/** Barras deitadas, uma por linha, com uma ou mais partes. */
export function Barras({ linhas, vazio }: { linhas: LinhaBarras[]; vazio: string }) {
  const totais = linhas.map((l) => l.partes.reduce((s, p) => s + p.valor, 0));
  const max = Math.max(0, ...totais);
  if (!linhas.length)
    return (
      <div className="barras barras-vazias">
        <i />
        <i />
        <i />
        <p>{vazio}</p>
      </div>
    );
  const partes = linhas[0]?.partes ?? [];
  return (
    <>
      {partes.length > 1 && <Legenda itens={partes} />}
      <ul className="barras">
        {linhas.map((l, i) => {
          const total = totais[i] ?? 0;
          return (
            <li key={l.id}>
              <span>{l.nome}</span>
              <b className="num">{fmtBRL(total)}</b>
              <span className="barras-trilho">
                {l.partes
                  .filter((p) => p.valor > 0)
                  .map((p) => (
                    <i
                      key={p.nome}
                      className={`serie${p.cor}`}
                      style={{ width: `${max > 0 ? (p.valor / max) * 100 : 0}%` }}
                      data-dica={`${p.nome}: ${fmtBRL(p.valor)}${l.partes.length > 1 ? `, ${pct(p.valor, total)}%` : ''}`}
                    />
                  ))}
              </span>
            </li>
          );
        })}
      </ul>
    </>
  );
}
