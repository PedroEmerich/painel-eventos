/** Barra de proporção. O número sempre vem escrito ao lado. */
export function Barra({ valor, max, serie = 1 }: { valor: number; max: number; serie?: 1 | 2 }) {
  const pct = max > 0 ? Math.max(0, Math.min(100, (valor / max) * 100)) : 0;
  return (
    <span className="barra" aria-hidden="true">
      <i className={`serie${serie}`} style={{ width: `${pct}%` }} />
    </span>
  );
}
