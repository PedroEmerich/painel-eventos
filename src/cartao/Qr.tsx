import { useMemo } from 'react';
import { create } from 'qrcode';

/** SVG nítido em qualquer tela, com a margem que o leitor precisa. */
export function Qr({ texto, nome }: { texto: string; nome: string }) {
  const { lado, d } = useMemo(() => {
    const m = create(texto, { errorCorrectionLevel: 'M' }).modules;
    let d = '';
    for (let y = 0; y < m.size; y++) for (let x = 0; x < m.size; x++) if (m.get(y, x)) d += `M${x + 4} ${y + 4}h1v1h-1z`;
    return { lado: m.size + 8, d };
  }, [texto]);
  return (
    <svg className="qr" viewBox={`0 0 ${lado} ${lado}`} role="img" aria-label={nome} shapeRendering="crispEdges">
      <path fill="#fff" d={`M0 0h${lado}v${lado}H0z`} />
      <path fill="#000" d={d} />
    </svg>
  );
}
